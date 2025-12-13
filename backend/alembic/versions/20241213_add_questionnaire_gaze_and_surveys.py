"""add questionnaire gaze and survey tables and widen questionnaire columns

Revision ID: 20241213_add_questionnaire_gaze_and_surveys
Revises: None
Create Date: 2025-12-13
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "20241213_add_questionnaire_gaze_and_surveys"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Widen existing questionnaire columns (use batch to support SQLite)
    with op.batch_alter_table("questionnaire_responses", recreate="always") as batch_op:
        batch_op.alter_column(
            "q1_contains_errors",
            existing_type=sa.String(length=10),
            type_=sa.String(length=50),
            existing_nullable=False,
        )
        batch_op.alter_column(
            "q3_extent",
            existing_type=sa.String(length=30),
            type_=sa.String(length=50),
            existing_nullable=True,
        )

    # New table: questionnaire_gaze_data
    op.create_table(
        "questionnaire_gaze_data",
        sa.Column("id", sa.Integer(), primary_key=True, index=True),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("trial_id", sa.String(length=100), nullable=False, index=True),
        sa.Column("questionnaire_start_time", sa.Float(), nullable=False),
        sa.Column("questionnaire_end_time", sa.Float(), nullable=False),
        sa.Column("questionnaire_duration_ms", sa.Float(), nullable=False),
        sa.Column("raw_gaze_count", sa.Integer(), nullable=False, default=0),
        sa.Column("total_samples", sa.Integer(), nullable=False),
        sa.Column("valid_samples", sa.Integer(), nullable=False),
        sa.Column("missing_percentage", sa.Float(), nullable=False),
        sa.Column("mean_x", sa.Float()),
        sa.Column("mean_y", sa.Float()),
        sa.Column("std_x", sa.Float()),
        sa.Column("std_y", sa.Float()),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "idx_questionnaire_gaze_session_trial",
        "questionnaire_gaze_data",
        ["session_id", "trial_id"],
    )

    # New table: demographics
    op.create_table(
        "demographics",
        sa.Column("id", sa.Integer(), primary_key=True, index=True),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, unique=True, index=True),
        sa.Column("age_range", sa.String(length=50), nullable=False),
        sa.Column("gender", sa.String(length=50), nullable=False),
        sa.Column("gender_self_describe", sa.String(length=200)),
        sa.Column("education", sa.String(length=100), nullable=False),
        sa.Column("education_other", sa.String(length=200)),
        sa.Column("field_of_study", sa.String(length=100), nullable=False),
        sa.Column("field_of_study_other", sa.String(length=200)),
        sa.Column("english_proficiency", sa.String(length=50), nullable=False),
        sa.Column("llm_usage_frequency", sa.String(length=50), nullable=False),
        sa.Column("ai_trust", sa.String(length=50), nullable=False),
        sa.Column("ai_hallucination_experience", sa.String(length=50), nullable=False),
        sa.Column("vision_conditions", sa.JSON(), nullable=False),
        sa.Column("vision_condition_other", sa.String(length=200)),
        sa.Column("privacy_consent", sa.Boolean(), nullable=False),
        sa.Column("share_data_consent", sa.Boolean(), nullable=False),
        sa.Column("summary_consent", sa.Boolean(), nullable=False),
        sa.Column("summary_email", sa.String(length=200)),
        sa.Column("signature", sa.String(length=200), nullable=False),
        sa.Column("consent_date", sa.String(length=50), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "idx_demographics_session_unique",
        "demographics",
        ["session_id"],
        unique=True,
    )

    # New table: post_surveys
    op.create_table(
        "post_surveys",
        sa.Column("id", sa.Integer(), primary_key=True, index=True),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, unique=True, index=True),
        sa.Column("instruction_clarity", sa.String(length=20), nullable=False),
        sa.Column("equipment_comfort", sa.String(length=20), nullable=False),
        sa.Column("task_flow", sa.String(length=20), nullable=False),
        sa.Column("task_confidence", sa.String(length=20), nullable=False),
        sa.Column("cognitive_load", sa.String(length=50), nullable=False),
        sa.Column("comments", sa.Text()),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "idx_post_survey_session_unique",
        "post_surveys",
        ["session_id"],
        unique=True,
    )

    # New table: topic_selections
    op.create_table(
        "topic_selections",
        sa.Column("id", sa.Integer(), primary_key=True, index=True),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, unique=True, index=True),
        sa.Column("selected_topic_ids", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "idx_topic_selection_session_unique",
        "topic_selections",
        ["session_id"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index("idx_topic_selection_session_unique", table_name="topic_selections")
    op.drop_table("topic_selections")

    op.drop_index("idx_post_survey_session_unique", table_name="post_surveys")
    op.drop_table("post_surveys")

    op.drop_index("idx_demographics_session_unique", table_name="demographics")
    op.drop_table("demographics")

    op.drop_index("idx_questionnaire_gaze_session_trial", table_name="questionnaire_gaze_data")
    op.drop_table("questionnaire_gaze_data")

    with op.batch_alter_table("questionnaire_responses", recreate="always") as batch_op:
        batch_op.alter_column(
            "q3_extent",
            existing_type=sa.String(length=50),
            type_=sa.String(length=30),
            existing_nullable=True,
        )
        batch_op.alter_column(
            "q1_contains_errors",
            existing_type=sa.String(length=50),
            type_=sa.String(length=10),
            existing_nullable=False,
        )
