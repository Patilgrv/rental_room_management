from decimal import Decimal

from fastapi import HTTPException, status

from app.domain.invoice_calculator import InvoiceCalculationInput, InvoiceCalculator
from app.models.meter_reading import MeterReadingStatus
from app.models.tenancy import TenancyStatus
from app.repositories.meter_reading_repository import MeterReadingRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.invoice import InvoicePreviewRequest, InvoicePreviewResponse


class InvoiceService:
    def __init__(
        self,
        tenancies: TenancyRepository,
        readings: MeterReadingRepository,
        calculator: InvoiceCalculator | None = None,
    ) -> None:
        self.tenancies = tenancies
        self.readings = readings
        self.calculator = calculator or InvoiceCalculator()

    def preview(self, payload: InvoicePreviewRequest) -> InvoicePreviewResponse:
        tenancy = self.tenancies.get(payload.tenancy_id)
        if tenancy is None or tenancy.status != TenancyStatus.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Tenancy is not active"
            )

        reading = self.readings.get(payload.meter_reading_id)
        if reading is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Meter reading not found"
            )
        if reading.status != MeterReadingStatus.confirmed or reading.confirmed_reading is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only confirmed readings can be used for invoice preview",
            )
        if reading.tenancy_id != tenancy.id or reading.room_id != tenancy.room_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Meter reading does not belong to tenancy",
            )

        electricity_rate = (
            tenancy.electricity_rate_override
            if tenancy.electricity_rate_override is not None
            else tenancy.room.electricity_rate
        )
        try:
            result = self.calculator.calculate(
                InvoiceCalculationInput(
                    billing_month=payload.billing_month,
                    previous_reading=reading.previous_reading,
                    current_reading=reading.confirmed_reading,
                    electricity_rate=electricity_rate,
                    rent_amount=tenancy.agreed_rent,
                    previous_balance=Decimal("0.00"),
                    other_charges=payload.other_charges,
                    credits=payload.credits,
                    due_day=tenancy.room.due_day,
                )
            )
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

        return InvoicePreviewResponse(
            room_id=tenancy.room_id,
            tenancy_id=tenancy.id,
            meter_reading_id=reading.id,
            billing_month=payload.billing_month,
            can_issue=True,
            previous_reading=result.previous_reading,
            current_reading=result.current_reading,
            units_consumed=result.units_consumed,
            electricity_rate=result.electricity_rate,
            electricity_amount=result.electricity_amount,
            rent_amount=result.rent_amount,
            previous_balance=result.previous_balance,
            other_charges=result.other_charges,
            credits=result.credits,
            total_amount=result.total_amount,
            due_date=result.due_date,
            warnings=result.warnings,
        )
