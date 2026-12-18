import asyncio
import json
import logging
import re
import socket
from collections import deque
from datetime import datetime, timezone
from typing import Any, Optional

logger = logging.getLogger(__name__)

BUFFER_SIZE = 1000
TAIL_ON_FIRST_CONNECT = 200
RETRY_DELAY_SEC = 5
SUBSCRIBER_QUEUE_SIZE = 500
MANAGER_CONTAINER_LABEL = "sh-core.manager"

_LEVEL_RE = re.compile(r"\b(CRITICAL|ERROR|WARNING|WARN|INFO|DEBUG)\b")
_DOCKER_TS_RE = re.compile(r"^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z)\s(.*)$", re.DOTALL)


def parse_level(message: str) -> str:
	if "✅" in message:
		return "SUCCESS"
	if "❌" in message:
		return "ERROR"
	if "⚠️" in message:
		return "WARNING"
	match = _LEVEL_RE.search(message)
	if match:
		level = match.group(1)
		return "WARNING" if level == "WARN" else level
	return "INFO"


def split_docker_line(line: str) -> tuple[str, str]:
	"""Отделяет docker timestamp (--timestamps) от текста сообщения."""
	match = _DOCKER_TS_RE.match(line)
	if match:
		return match.group(1), match.group(2)
	return datetime.now(timezone.utc).isoformat(), line


async def _run_cmd(*args: str) -> tuple[int, str]:
	proc = await asyncio.create_subprocess_exec(
		*args,
		stdout=asyncio.subprocess.PIPE,
		stderr=asyncio.subprocess.PIPE,
	)
	stdout, _ = await proc.communicate()
	return proc.returncode or 0, stdout.decode("utf-8", errors="replace").strip()


async def resolve_manager_container_id() -> Optional[str]:
	"""
	Определяет id контейнера менеджера модулей.
	Сначала пробует hostname (при запуске внутри контейнера это его id),
	затем — поиск по label sh-core.manager.
	"""
	hostname = socket.gethostname()
	if hostname:
		code, out = await _run_cmd("docker", "inspect", "--format", "{{.Id}}", hostname)
		if code == 0 and out:
			return out
	code, out = await _run_cmd(
		"docker", "ps", "-aq", "--filter", f"label={MANAGER_CONTAINER_LABEL}"
	)
	if code == 0 and out:
		return out.splitlines()[0]
	return None


async def inspect_container_state(container_id: str) -> dict[str, Any]:
	code, out = await _run_cmd(
		"docker", "inspect", "--format", "{{json .State}}", container_id
	)
	if code != 0 or not out:
		return {"state": "unavailable", "container": None, "started_at": None}
	try:
		state = json.loads(out)
	except json.JSONDecodeError:
		return {"state": "unavailable", "container": container_id, "started_at": None}
	running = bool(state.get("Running"))
	return {
		"state": "running" if running else "stopped",
		"container": container_id,
		"started_at": state.get("StartedAt"),
	}


async def get_recent_logs(container_id: str, tail: int) -> list[dict[str, Any]]:
	"""Разовое чтение последних логов контейнера (HTTP fallback без потока)."""
	tail = max(1, min(tail, BUFFER_SIZE))
	code, out = await _run_cmd(
		"docker", "logs", "--timestamps", "--tail", str(tail), container_id
	)
	if code != 0:
		return []
	result = []
	for seq, line in enumerate(out.splitlines(), start=1):
		if not line:
			continue
		timestamp, text = split_docker_line(line)
		result.append({
			"type": "log",
			"data": {
				"seq": seq,
				"time": timestamp,
				"level": parse_level(text),
				"message": text,
			},
		})
	return result


class ManagerLogBroadcaster:
	"""
	Один общий поток чтения `docker logs --follow` для всех подключенных
	клиентов. Стартует при первом подписчике и останавливается, когда
	подписчиков не осталось.
	"""

	def __init__(self) -> None:
		self._buffer: deque[dict[str, Any]] = deque(maxlen=BUFFER_SIZE)
		self._seq = 0
		self._subscribers: set[asyncio.Queue] = set()
		self._task: Optional[asyncio.Task] = None
		self._proc: Optional[asyncio.subprocess.Process] = None
		self._lock = asyncio.Lock()
		self._status: dict[str, Any] = {
			"state": "unknown",
			"container": None,
			"started_at": None,
			"last_activity": None,
		}

	@property
	def status(self) -> dict[str, Any]:
		return dict(self._status)

	def history(self) -> list[dict[str, Any]]:
		return list(self._buffer)

	async def subscribe(self) -> asyncio.Queue:
		queue: asyncio.Queue = asyncio.Queue(maxsize=SUBSCRIBER_QUEUE_SIZE)
		async with self._lock:
			self._subscribers.add(queue)
			if self._task is None or self._task.done():
				self._task = asyncio.create_task(self._run())
		return queue

	async def unsubscribe(self, queue: asyncio.Queue) -> None:
		async with self._lock:
			self._subscribers.discard(queue)
			if not self._subscribers and self._task is not None:
				self._task.cancel()
				self._task = None

	def _publish(self, message: dict[str, Any]) -> None:
		for queue in list(self._subscribers):
			try:
				queue.put_nowait(message)
			except asyncio.QueueFull:
				logger.warning("manager logs: subscriber queue is full, message dropped")

	def _publish_log(self, line: str) -> None:
		timestamp, text = split_docker_line(line)
		self._seq += 1
		message = {
			"type": "log",
			"data": {
				"seq": self._seq,
				"time": timestamp,
				"level": parse_level(text),
				"message": text,
			},
		}
		self._buffer.append(message)
		self._status["last_activity"] = timestamp
		self._publish(message)

	def _publish_status(self, status: dict[str, Any]) -> None:
		self._status.update(status)
		self._publish({"type": "status", "data": self.status})

	async def _stop_proc(self) -> None:
		if self._proc is None:
			return
		try:
			self._proc.terminate()
			try:
				await asyncio.wait_for(self._proc.wait(), timeout=5)
			except asyncio.TimeoutError:
				self._proc.kill()
				await self._proc.wait()
		except ProcessLookupError:
			pass
		finally:
			self._proc = None

	async def _stream_container(self, container_id: str, since: Optional[str]) -> None:
		"""Читает `docker logs --follow` до завершения процесса или отмены."""
		cmd = ["docker", "logs", "--follow", "--timestamps"]
		if since:
			cmd += ["--since", since, "--tail", "0"]
		else:
			cmd += ["--tail", str(TAIL_ON_FIRST_CONNECT)]
		cmd.append(container_id)

		self._proc = await asyncio.create_subprocess_exec(
			*cmd,
			stdout=asyncio.subprocess.PIPE,
			stderr=asyncio.subprocess.STDOUT,
		)
		assert self._proc.stdout is not None
		while True:
			line_bytes = await self._proc.stdout.readline()
			if not line_bytes:
				break
			line = line_bytes.decode("utf-8", errors="replace").rstrip("\n")
			if line:
				self._publish_log(line)
		await self._proc.wait()
		self._proc = None

	async def _run(self) -> None:
		since: Optional[str] = None
		try:
			while True:
				container_id = await resolve_manager_container_id()
				if container_id is None:
					self._publish_status(
						{"state": "unavailable", "container": None, "started_at": None}
					)
					await asyncio.sleep(RETRY_DELAY_SEC)
					continue

				state = await inspect_container_state(container_id)
				self._publish_status(state)
				if state["state"] != "running":
					await asyncio.sleep(RETRY_DELAY_SEC)
					continue

				try:
					await self._stream_container(container_id, since)
				except FileNotFoundError:
					logger.error("manager logs: docker CLI is not available")
					self._publish_status(
						{"state": "unavailable", "container": None, "started_at": None}
					)
					await asyncio.sleep(RETRY_DELAY_SEC)
					continue

				# поток завершился (остановка/перезапуск контейнера или сбой docker)
				since = datetime.now(timezone.utc).isoformat()
				state = await inspect_container_state(container_id)
				self._publish_status(state)
				await asyncio.sleep(RETRY_DELAY_SEC)
		except asyncio.CancelledError:
			pass
		finally:
			await self._stop_proc()


manager_log_broadcaster = ManagerLogBroadcaster()
