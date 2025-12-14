"""Make summary_consent and summary_email nullable in demographics table

Revision ID: 003
Revises: 002
Create Date: 2025-12-14
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "003"
down_revision = "002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Make summary_consent and summary_email nullable."""
    # Make summary_consent nullable
    op.alter_column(
        "demographics",
        "summary_consent",
        existing_type=sa.Boolean(),
        nullable=True,
        server_default=sa.literal(None),
    )
    
    # Make summary_email nullable
    op.alter_column(
        "demographics",
        "summary_email",
        existing_type=sa.String(length=200),
        nullable=True,
        server_default=sa.literal(None),
    )


def downgrade() -> None:
    """Downgrade not supported."""
    pass
