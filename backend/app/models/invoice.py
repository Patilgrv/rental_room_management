from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import Date, DateTime, Enum, ForeignKey, Numeric, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.mixins import TimestampMixin


class InvoiceStatus(StrEnum):
    issued = "issued"
    paid = "paid"
    cancelled = "cancelled"


class Invoice(Base, TimestampMixin):
    __tablename__ = "invoices"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    invoice_number: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    room_id: Mapped[UUID] = mapped_column(ForeignKey("rooms.id", ondelete="RESTRICT"), index=True)
    tenancy_id: Mapped[UUID] = mapped_column(
        ForeignKey("tenancies.id", ondelete="RESTRICT"),
        index=True,
    )
    meter_reading_id: Mapped[UUID] = mapped_column(
        ForeignKey("meter_readings.id", ondelete="RESTRICT"),
        index=True,
    )
    billing_month: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    previous_reading: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    current_reading: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    units_consumed: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    electricity_rate: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    electricity_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    rent_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    previous_balance: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    other_charges: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    credits: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[InvoiceStatus] = mapped_column(
        Enum(InvoiceStatus, name="invoice_status"),
        default=InvoiceStatus.issued,
        server_default=InvoiceStatus.issued.value,
        nullable=False,
    )
    notes: Mapped[str | None] = mapped_column(String(500))
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    room = relationship("Room")
    tenancy = relationship("Tenancy")
    meter_reading = relationship("MeterReading")
