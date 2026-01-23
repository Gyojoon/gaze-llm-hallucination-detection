"""Add target_id to TrialGazePoint

Revision ID: b47f0e82dabe
Revises: 017
Create Date: 2026-01-23 11:53:12.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b47f0e82dabe'
down_revision = '017'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('trial_gaze_points', sa.Column('target_id', sa.String(length=100), nullable=True))


def downgrade() -> None:
    op.drop_column('trial_gaze_points', 'target_id')
