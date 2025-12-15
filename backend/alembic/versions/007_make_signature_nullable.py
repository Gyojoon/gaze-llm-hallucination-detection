"""Make Demographics.signature nullable to move signature to consent DB

Revision ID: 007
Revises: 006
Create Date: 2025-12-15
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '007'
down_revision = '006'
branch_labels = None
depends_on = None

def upgrade():
    with op.batch_alter_table('demographics') as batch_op:
        batch_op.alter_column('signature', existing_type=sa.String(length=200), nullable=True)


def downgrade():
    # Set empty string for NULL signature before making it non-nullable again
    conn = op.get_bind()
    conn.execute(sa.text("UPDATE demographics SET signature = '' WHERE signature IS NULL"))
    with op.batch_alter_table('demographics') as batch_op:
        batch_op.alter_column('signature', existing_type=sa.String(length=200), nullable=False)
