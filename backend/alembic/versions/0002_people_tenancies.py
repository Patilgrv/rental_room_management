"""people tenancies occupants

Revision ID: 0002_people_tenancies
Revises: 0001_foundation
Create Date: 2026-07-25 00:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql  # Import PostgreSQL dialect

revision: str = "0002_people_tenancies"
down_revision: str | None = "0001_foundation"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Define PostgreSQL Enum types with create_type=False
    tenancy_status = postgresql.ENUM("active", "ended", name="tenancy_status", create_type=False)
    occupant_role = postgresql.ENUM("primary", "occupant", name="occupant_role", create_type=False)
    
    # Create the types safely first
    tenancy_status.create(op.get_bind(), checkfirst=True)
    occupant_role.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "persons",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("full_name", sa.String(length=160), nullable=False),
        sa.Column("phone", sa.String(length=40), nullable=True),
        sa.Column("email", sa.String(length=320), nullable=True),
        sa.Column("active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_persons"),
    )

    op.create_table(
        "tenancies",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("room_id", sa.Uuid(), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=True),
        sa.Column("agreed_rent", sa.Numeric(12, 2), nullable=False),
        sa.Column("electricity_rate_override", sa.Numeric(12, 2), nullable=True),
        sa.Column("deposit", sa.Numeric(12, 2), server_default="0", nullable=False),
        sa.Column("expected_occupants", sa.Integer(), server_default="1", nullable=False),
        sa.Column("status", tenancy_status, server_default="active", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("agreed_rent >= 0", name="ck_tenancies_agreed_rent_non_negative"),
        sa.CheckConstraint("deposit >= 0", name="ck_tenancies_deposit_non_negative"),
        sa.CheckConstraint("end_date IS NULL OR end_date >= start_date", name="ck_tenancies_date_order"),
        sa.CheckConstraint("expected_occupants >= 1", name="ck_tenancies_expected_occupants_min"),
        sa.ForeignKeyConstraint(
            ["room_id"],
            ["rooms.id"],
            name="fk_tenancies_room_id_rooms",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_tenancies"),
    )
    op.create_index("ix_tenancies_room_id", "tenancies", ["room_id"])

    op.create_table(
        "tenancy_occupants",
        sa.Column("tenancy_id", sa.Uuid(), nullable=False),
        sa.Column("person_id", sa.Uuid(), nullable=False),
        sa.Column("role", occupant_role, server_default="occupant", nullable=False),
        sa.Column("relationship", sa.String(length=80), nullable=True),
        sa.Column("joined_date", sa.Date(), nullable=False),
        sa.Column("left_date", sa.Date(), nullable=True),
        sa.Column("rent_responsible", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.CheckConstraint("left_date IS NULL OR left_date >= joined_date", name="ck_occupants_date_order"),
        sa.ForeignKeyConstraint(
            ["person_id"],
            ["persons.id"],
            name="fk_tenancy_occupants_person_id_persons",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["tenancy_id"],
            ["tenancies.id"],
            name="fk_tenancy_occupants_tenancy_id_tenancies",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("tenancy_id", "person_id", name="pk_tenancy_occupants"),
    )


def downgrade() -> None:
    op.drop_table("tenancy_occupants")
    op.drop_index("ix_tenancies_room_id", table_name="tenancies")
    op.drop_table("tenancies")
    op.drop_table("persons")
    postgresql.ENUM(name="occupant_role").drop(op.get_bind(), checkfirst=True)
    postgresql.ENUM(name="tenancy_status").drop(op.get_bind(), checkfirst=True)