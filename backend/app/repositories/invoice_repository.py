from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.invoice import Invoice, InvoiceStatus


class InvoiceRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_tenancy_month(self, tenancy_id, billing_month: date) -> Invoice | None:
        statement = select(Invoice).where(
            Invoice.tenancy_id == tenancy_id,
            Invoice.billing_month == billing_month,
        )
        return self.db.scalar(statement)

    def get(self, invoice_id: UUID) -> Invoice | None:
        return self.db.get(Invoice, invoice_id)

    def list(
        self,
        room_id: UUID | None = None,
        billing_month: date | None = None,
        status: InvoiceStatus | None = None,
    ) -> list[Invoice]:
        statement = select(Invoice).order_by(Invoice.issued_at.desc())

        if room_id is not None:
            statement = statement.where(Invoice.room_id == room_id)
        if billing_month is not None:
            statement = statement.where(Invoice.billing_month == billing_month)
        if status is not None:
            statement = statement.where(Invoice.status == status)

        return list(self.db.scalars(statement).all())

    def add(self, invoice: Invoice) -> Invoice:
        self.db.add(invoice)
        return invoice
