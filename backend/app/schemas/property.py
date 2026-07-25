from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class PropertyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    address: str = Field(min_length=1, max_length=500)
    timezone: str = Field(default="Asia/Kolkata", min_length=1, max_length=80)


class PropertyResponse(BaseModel):
    id: UUID
    name: str
    address: str
    timezone: str
    active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
