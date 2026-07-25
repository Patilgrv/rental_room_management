from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    ForeignKey,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
    true,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.mixins import TimestampMixin


class Room(Base, TimestampMixin):
    __tablename__ = "rooms"
    __table_args__ = (
        UniqueConstraint("property_id", "room_number", name="uq_rooms_property_room_number"),
        CheckConstraint("billing_day BETWEEN 1 AND 31", name="ck_rooms_billing_day_range"),
        CheckConstraint("due_day BETWEEN 1 AND 31", name="ck_rooms_due_day_range"),
        CheckConstraint("default_rent >= 0", name="ck_rooms_default_rent_non_negative"),
        CheckConstraint("electricity_rate >= 0", name="ck_rooms_electricity_rate_non_negative"),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    property_id: Mapped[UUID] = mapped_column(
        ForeignKey("properties.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    room_number: Mapped[str] = mapped_column(String(40), nullable=False)
    default_rent: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    electricity_rate: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    billing_day: Mapped[int] = mapped_column(nullable=False)
    due_day: Mapped[int] = mapped_column(nullable=False)
    active: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=true(), nullable=False
    )

    property = relationship("Property", back_populates="rooms")
