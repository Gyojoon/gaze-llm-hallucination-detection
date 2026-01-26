"""add target_id to trial_gaze_points

Revision ID: 019
Revises: 018
Create Date: 2026-01-26

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "019"
down_revision = "018"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if inspector.has_table("trial_gaze_points"):
        columns = {col.get("name") for col in inspector.get_columns("trial_gaze_points")}
        if "target_id" not in columns:
            op.add_column("trial_gaze_points", sa.Column("target_id", sa.String(length=100), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if inspector.has_table("trial_gaze_points"):
        columns = {col.get("name") for col in inspector.get_columns("trial_gaze_points")}
        if "target_id" in columns:
            op.drop_column("trial_gaze_points", "target_id")
