"""drop legacy automation tables

Revision ID: e4b7a2c91d05
Revises: c3f1a8e52b47
Create Date: 2026-12-06 12:00:00.000000

Удаляет таблицы старой реализации автоматизаций.
Automation v4 хранит данные в YAML и не использует эти таблицы.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e4b7a2c91d05'
down_revision: Union[str, None] = 'c3f1a8e52b47'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_table('actionelseitems')
    op.drop_table('actionitems')
    op.drop_table('conditionitems')
    op.drop_table('targetitems')
    op.drop_table('automations')


def downgrade() -> None:
    op.create_table('automations',
    sa.Column('name', sa.String(length=200), nullable=False),
    sa.Column('condition_type', sa.Enum('AND', 'OR', name='conditiontype'), nullable=True),
    sa.Column('is_enabled', sa.Boolean(), nullable=True),
    sa.PrimaryKeyConstraint('name')
    )
    op.create_table('targetitems',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('service', sa.String(length=200), nullable=False),
    sa.Column('trigger', sa.String(length=400), nullable=False),
    sa.Column('option', sa.String(length=200), nullable=True),
    sa.Column('automation', sa.String(length=200), nullable=True),
    sa.ForeignKeyConstraint(['automation'], ['automations.name'], name='fk_targetitems_automations_name_automation', ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('conditionitems',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('operation', sa.String(length=10), nullable=True),
    sa.Column('arg1_service', sa.String(length=200), nullable=False),
    sa.Column('arg1', sa.String(length=500), nullable=True),
    sa.Column('arg2_service', sa.String(length=200), nullable=False),
    sa.Column('arg2', sa.String(length=500), nullable=True),
    sa.Column('automation', sa.String(length=200), nullable=True),
    sa.ForeignKeyConstraint(['automation'], ['automations.name'], name='fk_conditionitems_automations_name_automation', ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('actionitems',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('index', sa.Integer(), nullable=False),
    sa.Column('service', sa.String(length=200), nullable=False),
    sa.Column('action', sa.String(length=200), nullable=False),
    sa.Column('data', sa.String(length=400), nullable=False),
    sa.Column('type_set', sa.String(length=10), nullable=True),
    sa.Column('automation', sa.String(length=200), nullable=True),
    sa.ForeignKeyConstraint(['automation'], ['automations.name'], name='fk_actionitems_automations_name_automation', ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('actionelseitems',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('index', sa.Integer(), nullable=False),
    sa.Column('service', sa.String(length=200), nullable=False),
    sa.Column('object', sa.String(length=200), nullable=True),
    sa.Column('field', sa.String(length=200), nullable=False),
    sa.Column('data', sa.String(length=400), nullable=False),
    sa.Column('type_set', sa.String(length=10), nullable=True),
    sa.Column('automation', sa.String(length=200), nullable=True),
    sa.ForeignKeyConstraint(['automation'], ['automations.name'], name='fk_actionelseitems_automations_name_automation', ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
