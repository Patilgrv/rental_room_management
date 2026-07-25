from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, Date, DateTime, Enum, ForeignKey, Numeric, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.mixins import TimestampMixin


class MeterReadingStatus(StrEnum):
    draft = "draft"
    confirmed = "confirmed"
    rejected = "rejected"


class MeterReading(Base, TimestampMixin):
    __tablename__ = "meter_readings"
    __table_args__ = (
        CheckConstraint("previous_reading >= 0", name="ck_meter_readings_previous_non_negative"),
        CheckConstraint(
            "confirmed_reading IS NULL OR confirmed_reading >= 0",
            name="ck_meter_readings_confirmed_non_negative",
        ),
        CheckConstraint(
            "confirmed_reading IS NULL OR confirmed_reading >= previous_reading",
            name="ck_meter_readings_confirmed_not_below_previous",
        ),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    room_id: Mapped[UUID] = mapped_column(
        ForeignKey("rooms.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    tenancy_id: Mapped[UUID] = mapped_column(
        ForeignKey("tenancies.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    reading_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    previous_reading: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    ocr_reading: Mapped[Decimal | None] = mapped_column(Numeric(12, 3))
    confirmed_reading: Mapped[Decimal | None] = mapped_column(Numeric(12, 3))
    image_key: Mapped[str | None] = mapped_column(String(500))
    confidence: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    status: Mapped[MeterReadingStatus] = mapped_column(
        Enum(MeterReadingStatus, name="meter_reading_status"),
        default=MeterReadingStatus.draft,
        server_default=MeterReadingStatus.draft.value,
        nullable=False,
    )
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    room = relationship("Room")
    tenancy = relationship("Tenancy")
