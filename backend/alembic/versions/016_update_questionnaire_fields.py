"""update questionnaire fields

- Makes legacy q1_type nullable
- Adds new normalized fields: q1_hallucinated, q2_mental_demand

Revision ID: 016
Revises: 015
Create Date: 2026-01-23

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "016"
down_revision = "015"
branch_labels = None
depends_on = None


def _has_column(inspector: sa.Inspector, table: str, column: str) -> bool:
    return any(col.get("name") == column for col in inspector.get_columns(table))


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("questionnaire_responses"):
        return

    # q1_type: allow NULL for newer clients that send q1_hallucinated instead.
    # On Postgres this is straightforward; on SQLite, Alembic may no-op depending on context.
    try:
        op.alter_column(
            "questionnaire_responses",
            "q1_type",
            existing_type=sa.String(length=50),
            nullable=True,
        )
    except Exception:
        # Keep migration resilient across different backends.
        pass

    if not _has_column(inspector, "questionnaire_responses", "q1_hallucinated"):
        op.add_column("questionnaire_responses", sa.Column("q1_hallucinated", sa.Boolean(), nullable=True))

    if not _has_column(inspector, "questionnaire_responses", "q2_mental_demand"):
        op.add_column("questionnaire_responses", sa.Column("q2_mental_demand", sa.Integer(), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("questionnaire_responses"):
        return

    if _has_column(inspector, "questionnaire_responses", "q2_mental_demand"):
        op.drop_column("questionnaire_responses", "q2_mental_demand")

    if _has_column(inspector, "questionnaire_responses", "q1_hallucinated"):
        op.drop_column("questionnaire_responses", "q1_hallucinated")

    # Best-effort restore NOT NULL on q1_type.
    try:
        op.alter_column(
            "questionnaire_responses",
            "q1_type",
            existing_type=sa.String(length=50),
            nullable=False,
        )
    except Exception:
        pass
