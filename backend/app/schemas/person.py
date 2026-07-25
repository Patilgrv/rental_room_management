from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class PersonCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=160)
    phone: str | None = Field(default=None, max_length=40)
    email: EmailStr | None = None
    emergency_contact_name: str | None = Field(default=None, max_length=160)
    emergency_contact_phone: str | None = Field(default=None, max_length=40)
    aadhaar_number: str | None = Field(default=None, min_length=12, max_length=20)
    photo_url: str | None = Field(default=None, max_length=500)
    aadhaar_card_image_url: str | None = Field(default=None, max_length=500)


class PersonUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=160)
    phone: str | None = Field(default=None, max_length=40)
    email: EmailStr | None = None
    emergency_contact_name: str | None = Field(default=None, max_length=160)
    emergency_contact_phone: str | None = Field(default=None, max_length=40)
    aadhaar_number: str | None = Field(default=None, min_length=12, max_length=20)
    photo_url: str | None = Field(default=None, max_length=500)
    aadhaar_card_image_url: str | None = Field(default=None, max_length=500)
    active: bool | None = None


class PersonResponse(BaseModel):
    id: UUID
    full_name: str
    phone: str | None
    email: EmailStr | None
    emergency_contact_name: str | None
    emergency_contact_phone: str | None
    aadhaar_number: str | None
    photo_url: str | None
    photo_public_id: str | None
    aadhaar_card_image_url: str | None
    aadhaar_card_image_public_id: str | None
    active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
