"""blocked hallucination question

- Makes q1_hallucinated nullable (not asked in Block 1)
- Adds q1_hallucinated_asked flag
- Adds trial_block (1 or 2)

Revision ID: 018
Revises: 017
Create Date: 2026-01-23

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "018"
down_revision = "017"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("questionnaire_responses"):
        return

    columns = {c.get("name") for c in inspector.get_columns("questionnaire_responses")}

    # Add new metadata columns
    if "q1_hallucinated_asked" not in columns:
        op.add_column(
            "questionnaire_responses",
            sa.Column("q1_hallucinated_asked", sa.Boolean(), nullable=False, server_default=sa.text("TRUE")),
        )

    if "trial_block" not in columns:
        op.add_column(
            "questionnaire_responses",
            sa.Column("trial_block", sa.Integer(), nullable=True),
        )

    # Make Q1 nullable to allow Block 1 submissions without the hallucination-awareness question.
    if "q1_hallucinated" in columns:
        op.alter_column(
            "questionnaire_responses",
            "q1_hallucinated",
            existing_type=sa.Boolean(),
            nullable=True,
        )

    # Remove server default from asked flag after creation
    try:
        op.alter_column(
            "questionnaire_responses",
            "q1_hallucinated_asked",
            existing_type=sa.Boolean(),
            server_default=None,
        )
    except Exception:
        pass


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("questionnaire_responses"):
        return

    columns = {c.get("name") for c in inspector.get_columns("questionnaire_responses")}

    # Best-effort: backfill NULL q1_hallucinated before making it NOT NULL
    if "q1_hallucinated" in columns:
        try:
            op.execute("UPDATE questionnaire_responses SET q1_hallucinated = FALSE WHERE q1_hallucinated IS NULL")
            op.alter_column(
                "questionnaire_responses",
                "q1_hallucinated",
                existing_type=sa.Boolean(),
                nullable=False,
            )
        except Exception:
            pass

    if "trial_block" in columns:
        op.drop_column("questionnaire_responses", "trial_block")

    if "q1_hallucinated_asked" in columns:
        op.drop_column("questionnaire_responses", "q1_hallucinated_asked")
