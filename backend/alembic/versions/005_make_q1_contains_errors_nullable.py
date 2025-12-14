"""Make q1_contains_errors nullable in questionnaire_responses table

Revision ID: 005
Revises: 004
Create Date: 2025-12-14
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "005"
down_revision = "004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Make q1_contains_errors nullable."""
    # Make q1_contains_errors nullable with default False
    op.alter_column(
        "questionnaire_responses",
        "q1_contains_errors",
        existing_type=sa.Boolean(),
        nullable=True,
        server_default=sa.literal(False),
    )


def downgrade() -> None:
    """Downgrade not supported."""
    pass
