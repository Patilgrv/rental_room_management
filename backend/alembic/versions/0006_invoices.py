"""invoices

Revision ID: 0006_invoices
Revises: 0005_person_cloudinary_images
Create Date: 2026-07-26 00:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0006_invoices"
down_revision: str | None = "0005_person_cloudinary_images"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    invoice_status = postgresql.ENUM(
        "issued",
        "paid",
        "cancelled",
        name="invoice_status",
        create_type=False,
    )
    invoice_status.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "invoices",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("invoice_number", sa.String(length=40), nullable=False),
        sa.Column("room_id", sa.Uuid(), nullable=False),
        sa.Column("tenancy_id", sa.Uuid(), nullable=False),
        sa.Column("meter_reading_id", sa.Uuid(), nullable=False),
        sa.Column("billing_month", sa.Date(), nullable=False),
        sa.Column("previous_reading", sa.Numeric(12, 3), nullable=False),
        sa.Column("current_reading", sa.Numeric(12, 3), nullable=False),
        sa.Column("units_consumed", sa.Numeric(12, 3), nullable=False),
        sa.Column("electricity_rate", sa.Numeric(12, 2), nullable=False),
        sa.Column("electricity_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("rent_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("previous_balance", sa.Numeric(12, 2), nullable=False),
        sa.Column("other_charges", sa.Numeric(12, 2), nullable=False),
        sa.Column("credits", sa.Numeric(12, 2), nullable=False),
        sa.Column("total_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("due_date", sa.Date(), nullable=False),
        sa.Column("status", invoice_status, server_default="issued", nullable=False),
        sa.Column("notes", sa.String(length=500), nullable=True),
        sa.Column("issued_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["meter_reading_id"], ["meter_readings.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["room_id"], ["rooms.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["tenancy_id"], ["tenancies.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id", name="pk_invoices"),
        sa.UniqueConstraint("invoice_number", name="uq_invoices_invoice_number"),
        sa.UniqueConstraint("tenancy_id", "billing_month", name="uq_invoices_tenancy_month"),
    )
    op.create_index("ix_invoices_billing_month", "invoices", ["billing_month"])
    op.create_index("ix_invoices_invoice_number", "invoices", ["invoice_number"])
    op.create_index("ix_invoices_meter_reading_id", "invoices", ["meter_reading_id"])
    op.create_index("ix_invoices_room_id", "invoices", ["room_id"])
    op.create_index("ix_invoices_tenancy_id", "invoices", ["tenancy_id"])


def downgrade() -> None:
    op.drop_index("ix_invoices_tenancy_id", table_name="invoices")
    op.drop_index("ix_invoices_room_id", table_name="invoices")
    op.drop_index("ix_invoices_meter_reading_id", table_name="invoices")
    op.drop_index("ix_invoices_invoice_number", table_name="invoices")
    op.drop_index("ix_invoices_billing_month", table_name="invoices")
    op.drop_table("invoices")
    postgresql.ENUM(name="invoice_status").drop(op.get_bind(), checkfirst=True)
