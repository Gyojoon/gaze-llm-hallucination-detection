"""clean questionnaire columns

- Backfills new columns from legacy ones
- Drops unused legacy columns
- Makes new columns NOT NULL

Revision ID: 017
Revises: 016
Create Date: 2026-01-23

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "017"
down_revision = "016"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("questionnaire_responses"):
        return

    columns = {c.get("name") for c in inspector.get_columns("questionnaire_responses")}

    # Best-effort backfill from legacy columns if they exist
    if "q1_hallucinated" in columns and "q1_type" in columns:
        op.execute(
            """
            UPDATE questionnaire_responses
            SET q1_hallucinated = CASE
                WHEN q1_hallucinated IS NOT NULL THEN q1_hallucinated
                WHEN q1_type IS NULL THEN NULL
                WHEN lower(q1_type) = 'no' THEN FALSE
                ELSE TRUE
            END
            """
        )

    if "q2_mental_demand" in columns and "q4_mental_demand" in columns:
        op.execute(
            """
            UPDATE questionnaire_responses
            SET q2_mental_demand = COALESCE(q2_mental_demand, q4_mental_demand)
            """
        )

    # Fill remaining NULLs with safe defaults so we can enforce NOT NULL.
    if "q1_hallucinated" in columns:
        op.execute("UPDATE questionnaire_responses SET q1_hallucinated = FALSE WHERE q1_hallucinated IS NULL")
    if "q2_mental_demand" in columns:
        op.execute("UPDATE questionnaire_responses SET q2_mental_demand = 0 WHERE q2_mental_demand IS NULL")

    # Enforce NOT NULL on new columns
    if "q1_hallucinated" in columns:
        op.alter_column(
            "questionnaire_responses",
            "q1_hallucinated",
            existing_type=sa.Boolean(),
            nullable=False,
        )
    if "q2_mental_demand" in columns:
        op.alter_column(
            "questionnaire_responses",
            "q2_mental_demand",
            existing_type=sa.Integer(),
            nullable=False,
        )

    # Drop legacy columns
    for legacy in ("q1_type", "q2_extent", "q3_confidence", "q4_mental_demand"):
        if legacy in columns:
            op.drop_column("questionnaire_responses", legacy)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("questionnaire_responses"):
        return

    columns = {c.get("name") for c in inspector.get_columns("questionnaire_responses")}

    # Re-add legacy columns (nullable)
    if "q1_type" not in columns:
        op.add_column("questionnaire_responses", sa.Column("q1_type", sa.String(length=50), nullable=True))
    if "q2_extent" not in columns:
        op.add_column("questionnaire_responses", sa.Column("q2_extent", sa.String(length=50), nullable=True))
    if "q3_confidence" not in columns:
        op.add_column("questionnaire_responses", sa.Column("q3_confidence", sa.Integer(), nullable=True))
    if "q4_mental_demand" not in columns:
        op.add_column("questionnaire_responses", sa.Column("q4_mental_demand", sa.Integer(), nullable=True))

    # Relax NOT NULL on new columns (best effort)
    if "q1_hallucinated" in columns:
        try:
            op.alter_column(
                "questionnaire_responses",
                "q1_hallucinated",
                existing_type=sa.Boolean(),
                nullable=True,
            )
        except Exception:
            pass

    if "q2_mental_demand" in columns:
        try:
            op.alter_column(
                "questionnaire_responses",
                "q2_mental_demand",
                existing_type=sa.Integer(),
                nullable=True,
            )
        except Exception:
            pass
