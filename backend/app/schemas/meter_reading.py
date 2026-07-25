from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ManualMeterReadingCreate(BaseModel):
    room_id: UUID
    tenancy_id: UUID
    reading_date: date
    confirmed_reading: Decimal = Field(ge=0, decimal_places=3)


class ImageMeterReadingCreate(BaseModel):
    room_id: UUID
    tenancy_id: UUID
    reading_date: date


class MeterReadingResponse(BaseModel):
    id: UUID
    room_id: UUID
    tenancy_id: UUID
    reading_date: date
    previous_reading: Decimal
    ocr_reading: Decimal | None
    confirmed_reading: Decimal | None
    image_key: str | None
    confidence: Decimal | None
    status: str
    confirmed_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
