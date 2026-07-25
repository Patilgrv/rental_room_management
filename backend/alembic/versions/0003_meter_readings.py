"""meter readings

Revision ID: 0003_meter_readings
Revises: 0002_people_tenancies
Create Date: 2026-07-25 00:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql  # Import PostgreSQL dialect

revision: str = "0003_meter_readings"
down_revision: str | None = "0002_people_tenancies"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Define PostgreSQL Enum type with create_type=False
    meter_reading_status = postgresql.ENUM(
        "draft", "confirmed", "rejected", name="meter_reading_status", create_type=False
    )
    
    # Create the type safely first
    meter_reading_status.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "meter_readings",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("room_id", sa.Uuid(), nullable=False),
        sa.Column("tenancy_id", sa.Uuid(), nullable=False),
        sa.Column("reading_date", sa.Date(), nullable=False),
        sa.Column("previous_reading", sa.Numeric(12, 3), nullable=False),
        sa.Column("ocr_reading", sa.Numeric(12, 3), nullable=True),
        sa.Column("confirmed_reading", sa.Numeric(12, 3), nullable=True),
        sa.Column("image_key", sa.String(length=500), nullable=True),
        sa.Column("confidence", sa.Numeric(5, 2), nullable=True),
        sa.Column("status", meter_reading_status, server_default="draft", nullable=False),
        sa.Column("confirmed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("previous_reading >= 0", name="ck_meter_readings_previous_non_negative"),
        sa.CheckConstraint(
            "confirmed_reading IS NULL OR confirmed_reading >= 0",
            name="ck_meter_readings_confirmed_non_negative",
        ),
        sa.CheckConstraint(
            "confirmed_reading IS NULL OR confirmed_reading >= previous_reading",
            name="ck_meter_readings_confirmed_not_below_previous",
        ),
        sa.ForeignKeyConstraint(
            ["room_id"],
            ["rooms.id"],
            name="fk_meter_readings_room_id_rooms",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["tenancy_id"],
            ["tenancies.id"],
            name="fk_meter_readings_tenancy_id_tenancies",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_meter_readings"),
    )
    op.create_index("ix_meter_readings_reading_date", "meter_readings", ["reading_date"])
    op.create_index("ix_meter_readings_room_id", "meter_readings", ["room_id"])
    op.create_index("ix_meter_readings_tenancy_id", "meter_readings", ["tenancy_id"])


def downgrade() -> None:
    op.drop_index("ix_meter_readings_tenancy_id", table_name="meter_readings")
    op.drop_index("ix_meter_readings_room_id", table_name="meter_readings")
    op.drop_index("ix_meter_readings_reading_date", table_name="meter_readings")
    op.drop_table("meter_readings")
    postgresql.ENUM(name="meter_reading_status").drop(op.get_bind(), checkfirst=True)