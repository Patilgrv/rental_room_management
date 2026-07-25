from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class RoomCreate(BaseModel):
    property_id: UUID
    room_number: str = Field(min_length=1, max_length=40)
    default_rent: Decimal = Field(ge=0, decimal_places=2)
    electricity_rate: Decimal = Field(ge=0, decimal_places=2)
    billing_day: int = Field(ge=1, le=31)
    due_day: int = Field(ge=1, le=31)


class RoomUpdate(BaseModel):
    room_number: str | None = Field(default=None, min_length=1, max_length=40)
    default_rent: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    electricity_rate: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    billing_day: int | None = Field(default=None, ge=1, le=31)
    due_day: int | None = Field(default=None, ge=1, le=31)
    active: bool | None = None


class RoomResponse(BaseModel):
    id: UUID
    property_id: UUID
    room_number: str
    default_rent: Decimal
    electricity_rate: Decimal
    billing_day: int
    due_day: int
    active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RoomBillingContext(BaseModel):
    room: RoomResponse
    effective_rent: Decimal
    effective_electricity_rate: Decimal
    billing_day: int
    due_day: int
