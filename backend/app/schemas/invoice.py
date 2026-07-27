from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator


class InvoicePreviewRequest(BaseModel):
    tenancy_id: UUID
    billing_month: date
    meter_reading_id: UUID
    other_charges: Decimal = Field(default=Decimal("0.00"), ge=0, decimal_places=2)
    credits: Decimal = Field(default=Decimal("0.00"), ge=0, decimal_places=2)
    notes: str | None = None

    @model_validator(mode="after")
    def billing_month_must_be_first_day(self):
        if self.billing_month.day != 1:
            raise ValueError("billing_month must be the first day of the month")
        return self


class InvoiceCalculation(BaseModel):
    previous_reading: Decimal
    current_reading: Decimal
    units_consumed: Decimal
    electricity_rate: Decimal
    electricity_amount: Decimal
    rent_amount: Decimal
    previous_balance: Decimal
    other_charges: Decimal
    credits: Decimal
    total_amount: Decimal
    due_date: date
    warnings: list[str] = Field(default_factory=list)


class InvoicePreviewResponse(InvoiceCalculation):
    room_id: UUID
    tenancy_id: UUID
    meter_reading_id: UUID
    billing_month: date
    can_issue: bool


class InvoiceCreateRequest(InvoicePreviewRequest):
    pass


class InvoiceResponse(InvoiceCalculation):
    id: UUID
    invoice_number: str
    room_id: UUID
    tenancy_id: UUID
    meter_reading_id: UUID
    billing_month: date
    status: str
    notes: str | None
    issued_at: datetime
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
