"""Drop signature and summary_email from demographics

Revision ID: 008
Revises: 007
Create Date: 2025-12-15
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '008'
down_revision = '007'
branch_labels = None
depends_on = None

def upgrade():
    # Use batch to support SQLite
    with op.batch_alter_table('demographics') as batch_op:
        # Columns may or may not exist depending on prior state; drop if present
        try:
            batch_op.drop_column('summary_email')
        except Exception:
            pass
        try:
            batch_op.drop_column('signature')
        except Exception:
            pass


def downgrade():
    # Recreate columns as nullable (data cannot be recovered)
    with op.batch_alter_table('demographics') as batch_op:
        try:
            batch_op.add_column(sa.Column('summary_email', sa.String(length=200), nullable=True))
        except Exception:
            pass
        try:
            batch_op.add_column(sa.Column('signature', sa.String(length=200), nullable=True))
        except Exception:
            pass
