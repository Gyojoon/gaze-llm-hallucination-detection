"""add consents table

Revision ID: 014
Revises: 013
Create Date: 2026-01-22

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "014"
down_revision = "013"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("consents"):
        op.create_table(
            "consents",
            sa.Column("id", sa.Integer(), primary_key=True, index=True),
            sa.Column(
                "session_id",
                sa.Integer(),
                sa.ForeignKey("sessions.id", ondelete="CASCADE"),
                nullable=False,
                unique=True,
                index=True,
            ),
            sa.Column("consent_flags", sa.JSON(), nullable=False),
            sa.Column("future_share", sa.Boolean(), nullable=False, server_default=sa.text("false")),
            sa.Column("consent_date", sa.String(length=50), nullable=False),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    existing_indexes = {index.get("name") for index in inspector.get_indexes("consents")}
    if "idx_consents_session_unique" not in existing_indexes:
        op.create_index("idx_consents_session_unique", "consents", ["session_id"], unique=True)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if inspector.has_table("consents"):
        existing_indexes = {index.get("name") for index in inspector.get_indexes("consents")}
        if "idx_consents_session_unique" in existing_indexes:
            op.drop_index("idx_consents_session_unique", table_name="consents")
        op.drop_table("consents")
