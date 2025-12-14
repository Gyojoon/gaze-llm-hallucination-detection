"""Add missing columns to questionnaire_responses table

Revision ID: 004
Revises: 003
Create Date: 2025-12-14
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "004"
down_revision = "003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add missing columns to questionnaire_responses table."""
    # Only add columns that don't exist yet
    # started_at_ms, finished_reading_at_ms, and submitted_at_ms already exist
    
    # Add q1_type column
    op.add_column('questionnaire_responses', sa.Column('q1_type', sa.String(50), nullable=False, server_default='unknown'))
    
    # Add q2_extent column
    op.add_column('questionnaire_responses', sa.Column('q2_extent', sa.String(50), nullable=True))
    
    # Add q3_confidence column
    op.add_column('questionnaire_responses', sa.Column('q3_confidence', sa.Integer(), nullable=False, server_default='0'))


def downgrade() -> None:
    """Downgrade not supported."""
    pass
