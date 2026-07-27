from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies import require_owner
from app.db.session import get_db
from app.models.invoice import InvoiceStatus
from app.models.user import User
from app.repositories.invoice_repository import InvoiceRepository
from app.repositories.meter_reading_repository import MeterReadingRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.invoice import (
    InvoiceCreateRequest,
    InvoicePreviewRequest,
    InvoicePreviewResponse,
    InvoiceResponse,
)
from app.services.invoice_service import InvoiceService

router = APIRouter(prefix="/invoices")


@router.get("", response_model=list[InvoiceResponse])
def list_invoices(
    room_id: UUID | None = None,
    billing_month: date | None = None,
    invoice_status: InvoiceStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> list[InvoiceResponse]:
    return InvoiceRepository(db).list(room_id, billing_month, invoice_status)


@router.post("/preview", response_model=InvoicePreviewResponse)
def preview_invoice(
    payload: InvoicePreviewRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> InvoicePreviewResponse:
    service = InvoiceService(TenancyRepository(db), MeterReadingRepository(db))
    return service.preview(payload)


@router.post("", response_model=InvoiceResponse, status_code=201)
def issue_invoice(
    payload: InvoiceCreateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> InvoiceResponse:
    service = InvoiceService(
        TenancyRepository(db),
        MeterReadingRepository(db),
        InvoiceRepository(db),
    )
    invoice = service.issue(payload)
    db.commit()
    db.refresh(invoice)
    return invoice


@router.get("/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
    invoice_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> InvoiceResponse:
    invoice = InvoiceRepository(db).get(invoice_id)
    if invoice is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invoice not found")
    return invoice
