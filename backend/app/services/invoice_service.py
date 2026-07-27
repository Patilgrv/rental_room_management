from datetime import UTC, datetime
from decimal import Decimal

from fastapi import HTTPException, status

from app.domain.invoice_calculator import InvoiceCalculationInput, InvoiceCalculator
from app.models.invoice import Invoice, InvoiceStatus
from app.models.meter_reading import MeterReadingStatus
from app.models.tenancy import TenancyStatus
from app.repositories.invoice_repository import InvoiceRepository
from app.repositories.meter_reading_repository import MeterReadingRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.invoice import InvoiceCreateRequest, InvoicePreviewRequest, InvoicePreviewResponse


class InvoiceService:
    def __init__(
        self,
        tenancies: TenancyRepository,
        readings: MeterReadingRepository,
        invoices: InvoiceRepository | None = None,
        calculator: InvoiceCalculator | None = None,
    ) -> None:
        self.tenancies = tenancies
        self.readings = readings
        self.invoices = invoices
        self.calculator = calculator or InvoiceCalculator()

    def preview(self, payload: InvoicePreviewRequest) -> InvoicePreviewResponse:
        tenancy, reading = self._validate_preview_inputs(payload)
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

    def issue(self, payload: InvoiceCreateRequest) -> Invoice:
        if self.invoices is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Invoice repository is not configured",
            )

        existing = self.invoices.get_by_tenancy_month(payload.tenancy_id, payload.billing_month)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Invoice already exists for tenancy and billing month",
            )

        preview = self.preview(payload)
        invoice = Invoice(
            invoice_number=self._invoice_number(preview.billing_month),
            room_id=preview.room_id,
            tenancy_id=preview.tenancy_id,
            meter_reading_id=preview.meter_reading_id,
            billing_month=preview.billing_month,
            previous_reading=preview.previous_reading,
            current_reading=preview.current_reading,
            units_consumed=preview.units_consumed,
            electricity_rate=preview.electricity_rate,
            electricity_amount=preview.electricity_amount,
            rent_amount=preview.rent_amount,
            previous_balance=preview.previous_balance,
            other_charges=preview.other_charges,
            credits=preview.credits,
            total_amount=preview.total_amount,
            due_date=preview.due_date,
            status=InvoiceStatus.issued,
            notes=payload.notes,
            issued_at=datetime.now(UTC),
        )
        self.invoices.add(invoice)
        return invoice

    def _validate_preview_inputs(self, payload: InvoicePreviewRequest):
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
        return tenancy, reading

    def _invoice_number(self, billing_month) -> str:
        timestamp = datetime.now(UTC).strftime("%Y%m%d%H%M%S%f")
        return f"INV-{billing_month:%Y%m}-{timestamp}"
