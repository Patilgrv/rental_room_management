from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import require_owner
from app.db.session import get_db
from app.models.user import User
from app.repositories.meter_reading_repository import MeterReadingRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.invoice import InvoicePreviewRequest, InvoicePreviewResponse
from app.services.invoice_service import InvoiceService

router = APIRouter(prefix="/invoices")


@router.post("/preview", response_model=InvoicePreviewResponse)
def preview_invoice(
    payload: InvoicePreviewRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> InvoicePreviewResponse:
    service = InvoiceService(TenancyRepository(db), MeterReadingRepository(db))
    return service.preview(payload)
