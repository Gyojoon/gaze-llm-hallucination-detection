"""Fix demographics table schema - rename age_range to age, remove gender_self_describe

Revision ID: 002
Revises: 001
Create Date: 2025-12-14
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "002"
down_revision = "001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Fix demographics table schema."""
    # Drop the gender_self_describe column if it exists
    op.drop_column("demographics", "gender_self_describe")
    
    # Rename age_range to age
    op.alter_column("demographics", "age_range", new_column_name="age")
    
    # Change age type from String to Integer
    # Parse age ranges like "18-24" to their lower bound
    op.execute("""
        ALTER TABLE demographics 
        ALTER COLUMN age TYPE INTEGER 
        USING CAST(
            CASE 
                WHEN age ~ '^\d+' THEN LEFT(age, POSITION('-' IN age) - 1)
                WHEN age = '' OR age IS NULL THEN '0'
                ELSE '0'
            END 
            AS INTEGER
        )
    """)


def downgrade() -> None:
    """Downgrade not supported."""
    pass
