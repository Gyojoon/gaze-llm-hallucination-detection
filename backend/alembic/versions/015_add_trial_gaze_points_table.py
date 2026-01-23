"""add trial_gaze_points table

Revision ID: 015
Revises: 014
Create Date: 2026-01-23

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "015"
down_revision = "014"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("trial_gaze_points"):
        op.create_table(
            "trial_gaze_points",
            sa.Column("id", sa.Integer(), primary_key=True, index=True),
            sa.Column(
                "session_id",
                sa.Integer(),
                sa.ForeignKey("sessions.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column("trial_id", sa.String(length=100), nullable=False, index=True),
            sa.Column("timestamp", sa.Float(), nullable=False, index=True),
            sa.Column("x", sa.Float(), nullable=False),
            sa.Column("y", sa.Float(), nullable=False),
            sa.Column("left_validity", sa.Boolean(), nullable=True),
            sa.Column("right_validity", sa.Boolean(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    existing_indexes = {index.get("name") for index in inspector.get_indexes("trial_gaze_points")}
    if "idx_trial_gaze_points_session_trial" not in existing_indexes:
        op.create_index(
            "idx_trial_gaze_points_session_trial",
            "trial_gaze_points",
            ["session_id", "trial_id"],
            unique=False,
        )
    if "idx_trial_gaze_points_session_ts" not in existing_indexes:
        op.create_index(
            "idx_trial_gaze_points_session_ts",
            "trial_gaze_points",
            ["session_id", "timestamp"],
            unique=False,
        )


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if inspector.has_table("trial_gaze_points"):
        existing_indexes = {index.get("name") for index in inspector.get_indexes("trial_gaze_points")}
        if "idx_trial_gaze_points_session_trial" in existing_indexes:
            op.drop_index("idx_trial_gaze_points_session_trial", table_name="trial_gaze_points")
        if "idx_trial_gaze_points_session_ts" in existing_indexes:
            op.drop_index("idx_trial_gaze_points_session_ts", table_name="trial_gaze_points")
        op.drop_table("trial_gaze_points")
