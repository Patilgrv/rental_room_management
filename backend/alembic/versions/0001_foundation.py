"""users properties rooms

Revision ID: 0001_foundation
Revises:
Create Date: 2026-07-25 00:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql  # <--- 1. Import postgresql dialect

revision: str = "0001_foundation"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 2. Use postgresql.ENUM explicitly
    user_role = postgresql.ENUM("owner", name="user_role", create_type=False)
    
    # Create the type safely first
    user_role.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        # 3. Pass postgresql.ENUM here — create_type=False prevents table creation from firing duplicate CREATE TYPE
        sa.Column("role", user_role, server_default="owner", nullable=False),
        sa.Column("active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_users"),
        sa.UniqueConstraint("email", name="uq_users_email"),
    )
    op.create_index("ix_users_email", "users", ["email"])

    op.create_table(
        "properties",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("address", sa.String(length=500), nullable=False),
        sa.Column("timezone", sa.String(length=80), server_default="Asia/Kolkata", nullable=False),
        sa.Column("active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_properties"),
    )

    op.create_table(
        "rooms",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("property_id", sa.Uuid(), nullable=False),
        sa.Column("room_number", sa.String(length=40), nullable=False),
        sa.Column("default_rent", sa.Numeric(12, 2), nullable=False),
        sa.Column("electricity_rate", sa.Numeric(12, 2), nullable=False),
        sa.Column("billing_day", sa.Integer(), nullable=False),
        sa.Column("due_day", sa.Integer(), nullable=False),
        sa.Column("active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("billing_day BETWEEN 1 AND 31", name="ck_rooms_billing_day_range"),
        sa.CheckConstraint("default_rent >= 0", name="ck_rooms_default_rent_non_negative"),
        sa.CheckConstraint("due_day BETWEEN 1 AND 31", name="ck_rooms_due_day_range"),
        sa.CheckConstraint("electricity_rate >= 0", name="ck_rooms_electricity_rate_non_negative"),
        sa.ForeignKeyConstraint(
            ["property_id"],
            ["properties.id"],
            name="fk_rooms_property_id_properties",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_rooms"),
        sa.UniqueConstraint("property_id", "room_number", name="uq_rooms_property_room_number"),
    )
    op.create_index("ix_rooms_property_id", "rooms", ["property_id"])


def downgrade() -> None:
    op.drop_index("ix_rooms_property_id", table_name="rooms")
    op.drop_table("rooms")
    op.drop_table("properties")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
    postgresql.ENUM(name="user_role").drop(op.get_bind(), checkfirst=True)