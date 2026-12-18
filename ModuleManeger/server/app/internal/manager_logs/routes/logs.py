import asyncio
import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect, WebSocketException
from auth_dep_lib import auth_privilege_dep

from app.configuration.settings import ROUTE_PREFIX
from app.internal.manager_logs.log_stream import manager_log_broadcaster, resolve_manager_container_id, inspect_container_state, get_recent_logs
from app.internal.manager_logs.ws_ticket import ws_ticket_manager

logger = logging.getLogger(__name__)

manager_auth = auth_privilege_dep("modules_manager")

router = APIRouter(
	prefix=f"{ROUTE_PREFIX}/manager",
	tags=["manager"],
	responses={404: {"description": "Not found"}},
)

ws_router = APIRouter(
	prefix=f"{ROUTE_PREFIX}/ws",
	tags=["manager"],
)


@router.get("/status")
async def get_manager_status(_: str = Depends(manager_auth)):
	try:
		container_id = await resolve_manager_container_id()
		if container_id is None:
			return {"state": "unavailable", "container": None, "started_at": None, "last_activity": manager_log_broadcaster.status.get("last_activity")}
		state = await inspect_container_state(container_id)
		state["last_activity"] = manager_log_broadcaster.status.get("last_activity")
		return state
	except Exception as e:
		return {"state": "unavailable", "container": None, "started_at": None, "last_activity": None, "error": str(e)}


@router.get("/logs")
async def get_manager_logs(tail: Optional[int] = None, _: str = Depends(manager_auth)):
	history = manager_log_broadcaster.history()
	if not history:
		container_id = await resolve_manager_container_id()
		if container_id is not None:
			history = await get_recent_logs(container_id, tail if tail and tail > 0 else 100)
	elif tail is not None and tail >= 0:
		history = history[-tail:] if tail > 0 else []
	return {"status": manager_log_broadcaster.status, "logs": history}


@router.get("/ws-ticket")
async def get_ws_ticket(user_id: str = Depends(manager_auth)):
	return {"ticket": ws_ticket_manager.create(user_id)}


@ws_router.websocket("/logs")
async def manager_logs_ws(websocket: WebSocket, ticket: str = ""):
	# браузерный WebSocket не может передать заголовки авторизации,
	# поэтому доступ — по одноразовому тикету, выданному через авторизованный HTTP-запрос
	user_id = ws_ticket_manager.consume(ticket)
	if user_id is None:
		raise WebSocketException(code=1008, reason="invalid ticket")

	await websocket.accept()
	queue = await manager_log_broadcaster.subscribe()
	try:
		for message in manager_log_broadcaster.history():
			await websocket.send_text(json.dumps(message, ensure_ascii=False))
		await websocket.send_text(json.dumps({"type": "status", "data": manager_log_broadcaster.status}, ensure_ascii=False))

		while True:
			get_task = asyncio.ensure_future(queue.get())
			recv_task = asyncio.ensure_future(websocket.receive_text())
			done, pending = await asyncio.wait(
				{get_task, recv_task}, return_when=asyncio.FIRST_COMPLETED
			)
			for task in pending:
				task.cancel()
			if recv_task in done:
				break
			await websocket.send_text(json.dumps(get_task.result(), ensure_ascii=False))
	except WebSocketDisconnect:
		pass
	except Exception as e:
		logger.warning(f"manager logs ws error: {e}")
	finally:
		await manager_log_broadcaster.unsubscribe(queue)
