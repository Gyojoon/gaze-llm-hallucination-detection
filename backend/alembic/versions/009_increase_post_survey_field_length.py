"""
Increase post-survey field length

Revision ID: 009
Revises: 008
Create Date: 2025-12-15
"""
revision = '009'
down_revision = '008'
branch_labels = None
depends_on = None
from alembic import op
import sqlalchemy as sa

def upgrade():
    op.alter_column('post_surveys', 'instruction_clarity', type_=sa.String(length=40))
    op.alter_column('post_surveys', 'equipment_comfort', type_=sa.String(length=40))
    op.alter_column('post_surveys', 'task_flow', type_=sa.String(length=40))
    op.alter_column('post_surveys', 'task_confidence', type_=sa.String(length=40))

def downgrade():
    op.alter_column('post_surveys', 'instruction_clarity', type_=sa.String(length=20))
    op.alter_column('post_surveys', 'equipment_comfort', type_=sa.String(length=20))
    op.alter_column('post_surveys', 'task_flow', type_=sa.String(length=20))
    op.alter_column('post_surveys', 'task_confidence', type_=sa.String(length=20))
