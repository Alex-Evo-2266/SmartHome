"""device connection_config instead of token

Revision ID: c3f1a8e52b47
Revises: db38d01fe3dc
Create Date: 2026-12-01 12:00:00.000000

Поле token заменяется на connection_config — JSON-строку с объектом
конфигурации подключения, структура которой определяется классом устройства
через device_config = ConfigSchema().

Содержимое token не переносится: ни один класс устройства его не использовал.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3f1a8e52b47'
down_revision: Union[str, None] = 'db38d01fe3dc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('devices', sa.Column('connection_config', sa.String(length=2000), nullable=True))
    op.drop_column('devices', 'token')


def downgrade() -> None:
    op.add_column('devices', sa.Column('token', sa.String(length=200), nullable=True))
    op.drop_column('devices', 'connection_config')
