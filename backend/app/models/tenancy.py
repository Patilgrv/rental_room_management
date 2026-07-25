from datetime import date
from decimal import Decimal
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    Enum,
    ForeignKey,
    Numeric,
    String,
    Uuid,
    false,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.orm import relationship as orm_relationship

from app.db.base import Base
from app.models.mixins import TimestampMixin


class TenancyStatus(StrEnum):
    active = "active"
    ended = "ended"


class OccupantRole(StrEnum):
    primary = "primary"
    occupant = "occupant"


class Tenancy(Base, TimestampMixin):
    __tablename__ = "tenancies"
    __table_args__ = (
        CheckConstraint("agreed_rent >= 0", name="ck_tenancies_agreed_rent_non_negative"),
        CheckConstraint("deposit >= 0", name="ck_tenancies_deposit_non_negative"),
        CheckConstraint("expected_occupants >= 1", name="ck_tenancies_expected_occupants_min"),
        CheckConstraint(
            "end_date IS NULL OR end_date >= start_date", name="ck_tenancies_date_order"
        ),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    room_id: Mapped[UUID] = mapped_column(
        ForeignKey("rooms.id", ondelete="RESTRICT"),
        index=True,
        nullable=False,
    )
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date)
    agreed_rent: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    electricity_rate_override: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    deposit: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    expected_occupants: Mapped[int] = mapped_column(default=1, nullable=False)
    status: Mapped[TenancyStatus] = mapped_column(
        Enum(TenancyStatus, name="tenancy_status"),
        default=TenancyStatus.active,
        server_default=TenancyStatus.active.value,
        nullable=False,
    )

    room = orm_relationship("Room")
    occupants = orm_relationship(
        "TenancyOccupant",
        back_populates="tenancy",
        cascade="all, delete-orphan",
    )


class TenancyOccupant(Base):
    __tablename__ = "tenancy_occupants"
    __table_args__ = (
        CheckConstraint(
            "left_date IS NULL OR left_date >= joined_date", name="ck_occupants_date_order"
        ),
    )

    tenancy_id: Mapped[UUID] = mapped_column(
        ForeignKey("tenancies.id", ondelete="RESTRICT"),
        primary_key=True,
    )
    person_id: Mapped[UUID] = mapped_column(
        ForeignKey("persons.id", ondelete="RESTRICT"),
        primary_key=True,
    )
    role: Mapped[OccupantRole] = mapped_column(
        Enum(OccupantRole, name="occupant_role"),
        default=OccupantRole.occupant,
        server_default=OccupantRole.occupant.value,
        nullable=False,
    )
    relationship: Mapped[str | None] = mapped_column(String(80))
    joined_date: Mapped[date] = mapped_column(Date, nullable=False)
    left_date: Mapped[date | None] = mapped_column(Date)
    rent_responsible: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=false(),
        nullable=False,
    )

    tenancy = orm_relationship("Tenancy", back_populates="occupants")
    person = orm_relationship("Person", back_populates="tenancies")
