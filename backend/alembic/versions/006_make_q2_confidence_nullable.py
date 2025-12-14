"""Make q2_confidence nullable in questionnaire_responses.

Revision ID: 006
Revises: 005
Create Date: 2025-12-14 19:05:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '006'
down_revision = '005'
branch_labels = None
depends_on = None


def upgrade():
    # Make q2_confidence nullable to match backend/frontend schema
    op.alter_column(
        'questionnaire_responses',
        'q2_confidence',
        existing_type=sa.Integer(),
        nullable=True
    )


def downgrade():
    # Revert q2_confidence to NOT NULL
    op.alter_column(
        'questionnaire_responses',
        'q2_confidence',
        existing_type=sa.Integer(),
        nullable=False
    )
