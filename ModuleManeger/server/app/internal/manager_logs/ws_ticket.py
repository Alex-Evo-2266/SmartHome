import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

TICKET_TTL_SEC = 60


class WsTicketManager:
	"""
	Одноразовые короткоживущие тикеты для подключения к WebSocket логов.
	Тикет выдаётся только через HTTP-эндпоинт, защищённый авторизацией,
	и не является access-токеном, поэтому безопасен в query-параметре.
	"""

	def __init__(self) -> None:
		self._tickets: dict[str, tuple[str, datetime]] = {}

	def create(self, user_id: str) -> str:
		self._cleanup()
		ticket = secrets.token_urlsafe(32)
		expires_at = datetime.now(timezone.utc) + timedelta(seconds=TICKET_TTL_SEC)
		self._tickets[ticket] = (user_id, expires_at)
		return ticket

	def consume(self, ticket: str) -> Optional[str]:
		item = self._tickets.pop(ticket, None)
		if item is None:
			return None
		user_id, expires_at = item
		if datetime.now(timezone.utc) > expires_at:
			return None
		return user_id

	def _cleanup(self) -> None:
		now = datetime.now(timezone.utc)
		expired = [key for key, (_, expires_at) in self._tickets.items() if expires_at < now]
		for key in expired:
			self._tickets.pop(key, None)


ws_ticket_manager = WsTicketManager()
