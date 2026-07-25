from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.person import PersonResponse


class TenancyCreate(BaseModel):
    room_id: UUID
    start_date: date
    agreed_rent: Decimal = Field(ge=0, decimal_places=2)
    electricity_rate_override: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    deposit: Decimal = Field(default=Decimal("0.00"), ge=0, decimal_places=2)
    expected_occupants: int = Field(default=1, ge=1)
    primary_person_id: UUID | None = None


class TenancyUpdate(BaseModel):
    agreed_rent: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    electricity_rate_override: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    deposit: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    expected_occupants: int | None = Field(default=None, ge=1)


class TenancyEndRequest(BaseModel):
    end_date: date


class OccupantCreate(BaseModel):
    person_id: UUID
    role: str = Field(default="occupant", pattern="^(primary|occupant)$")
    relationship: str | None = Field(default=None, max_length=80)
    joined_date: date
    rent_responsible: bool = False


class OccupantUpdate(BaseModel):
    role: str | None = Field(default=None, pattern="^(primary|occupant)$")
    relationship: str | None = Field(default=None, max_length=80)
    left_date: date | None = None
    rent_responsible: bool | None = None


class OccupantResponse(BaseModel):
    tenancy_id: UUID
    person_id: UUID
    person: PersonResponse | None = None
    role: str
    relationship: str | None
    joined_date: date
    left_date: date | None
    rent_responsible: bool

    model_config = ConfigDict(from_attributes=True)


class TenancyResponse(BaseModel):
    id: UUID
    room_id: UUID
    start_date: date
    end_date: date | None
    agreed_rent: Decimal
    electricity_rate_override: Decimal | None
    deposit: Decimal
    expected_occupants: int
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TenancyWithOccupantsResponse(TenancyResponse):
    occupants: list[OccupantResponse] = Field(default_factory=list)
