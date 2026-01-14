"""Drop legacy questionnaire columns

Revision ID: 010
Revises: 009
Create Date: 2026-01-12
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '010'
down_revision = '009'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Drop legacy questionnaire columns if they exist."""
    with op.batch_alter_table('questionnaire_responses') as batch_op:
        # Drop legacy columns introduced before the current questionnaire schema
        try:
            batch_op.drop_column('q1_contains_errors')
        except Exception:
            pass
        try:
            batch_op.drop_column('q2_confidence')
        except Exception:
            pass
        try:
            batch_op.drop_column('q3_extent')
        except Exception:
            pass


def downgrade() -> None:
    """Recreate legacy columns (nullable) on downgrade."""
    with op.batch_alter_table('questionnaire_responses') as batch_op:
        batch_op.add_column(sa.Column('q1_contains_errors', sa.Boolean(), nullable=True, server_default=sa.text('false')))
        batch_op.add_column(sa.Column('q2_confidence', sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column('q3_extent', sa.String(length=50), nullable=True))
