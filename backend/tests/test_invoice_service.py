from datetime import date
from decimal import Decimal
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.models.meter_reading import MeterReading, MeterReadingStatus
from app.models.room import Room
from app.models.tenancy import Tenancy, TenancyStatus
from app.schemas.invoice import InvoiceCreateRequest, InvoicePreviewRequest
from app.services.invoice_service import InvoiceService


class FakeTenancyRepository:
    def __init__(self, tenancy: Tenancy | None) -> None:
        self.tenancy = tenancy

    def get(self, tenancy_id):
        if self.tenancy is not None and self.tenancy.id == tenancy_id:
            return self.tenancy
        return None


class FakeMeterReadingRepository:
    def __init__(self, reading: MeterReading | None) -> None:
        self.reading = reading

    def get(self, reading_id):
        if self.reading is not None and self.reading.id == reading_id:
            return self.reading
        return None


class FakeInvoiceRepository:
    def __init__(self) -> None:
        self.invoices = []

    def get_by_tenancy_month(self, tenancy_id, billing_month):
        return next(
            (
                invoice
                for invoice in self.invoices
                if invoice.tenancy_id == tenancy_id and invoice.billing_month == billing_month
            ),
            None,
        )

    def add(self, invoice):
        self.invoices.append(invoice)
        return invoice


def test_invoice_preview_uses_confirmed_reading_and_tenancy_snapshot_values() -> None:
    room = Room(
        id=uuid4(),
        property_id=uuid4(),
        room_number="Room 1",
        default_rent=Decimal("4500.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
    )
    tenancy = Tenancy(
        id=uuid4(),
        room_id=room.id,
        room=room,
        start_date=date(2026, 7, 1),
        agreed_rent=Decimal("5000.00"),
        electricity_rate_override=Decimal("11.00"),
        deposit=Decimal("0.00"),
        expected_occupants=1,
        status=TenancyStatus.active,
    )
    reading = MeterReading(
        id=uuid4(),
        room_id=room.id,
        tenancy_id=tenancy.id,
        reading_date=date(2026, 7, 31),
        previous_reading=Decimal("100.000"),
        confirmed_reading=Decimal("125.000"),
        status=MeterReadingStatus.confirmed,
    )
    service = InvoiceService(FakeTenancyRepository(tenancy), FakeMeterReadingRepository(reading))

    preview = service.preview(
        InvoicePreviewRequest(
            tenancy_id=tenancy.id,
            billing_month=date(2026, 7, 1),
            meter_reading_id=reading.id,
            other_charges=Decimal("50.00"),
            credits=Decimal("25.00"),
        )
    )

    assert preview.electricity_rate == Decimal("11.00")
    assert preview.rent_amount == Decimal("5000.00")
    assert preview.electricity_amount == Decimal("275.00")
    assert preview.total_amount == Decimal("5300.00")


def test_invoice_preview_rejects_unconfirmed_reading() -> None:
    room = Room(
        id=uuid4(),
        property_id=uuid4(),
        room_number="Room 1",
        default_rent=Decimal("4500.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
    )
    tenancy = Tenancy(
        id=uuid4(),
        room_id=room.id,
        room=room,
        start_date=date(2026, 7, 1),
        agreed_rent=Decimal("5000.00"),
        deposit=Decimal("0.00"),
        expected_occupants=1,
        status=TenancyStatus.active,
    )
    reading = MeterReading(
        id=uuid4(),
        room_id=room.id,
        tenancy_id=tenancy.id,
        reading_date=date(2026, 7, 31),
        previous_reading=Decimal("100.000"),
        confirmed_reading=None,
        status=MeterReadingStatus.draft,
    )
    service = InvoiceService(FakeTenancyRepository(tenancy), FakeMeterReadingRepository(reading))

    with pytest.raises(HTTPException) as error:
        service.preview(
            InvoicePreviewRequest(
                tenancy_id=tenancy.id,
                billing_month=date(2026, 7, 1),
                meter_reading_id=reading.id,
            )
        )

    assert error.value.status_code == 400


def test_issue_invoice_persists_snapshot_values() -> None:
    room = _room()
    tenancy = _tenancy(room)
    reading = _confirmed_reading(room, tenancy)
    invoices = FakeInvoiceRepository()
    service = InvoiceService(
        FakeTenancyRepository(tenancy),
        FakeMeterReadingRepository(reading),
        invoices,
    )

    invoice = service.issue(
        InvoiceCreateRequest(
            tenancy_id=tenancy.id,
            billing_month=date(2026, 7, 1),
            meter_reading_id=reading.id,
            other_charges=Decimal("50.00"),
            credits=Decimal("25.00"),
            notes="Reviewed",
        )
    )

    assert invoice in invoices.invoices
    assert invoice.invoice_number.startswith("INV-202607-")
    assert invoice.rent_amount == Decimal("5000.00")
    assert invoice.electricity_amount == Decimal("275.00")
    assert invoice.total_amount == Decimal("5300.00")
    assert invoice.notes == "Reviewed"


def test_issue_invoice_rejects_duplicate_tenancy_month() -> None:
    room = _room()
    tenancy = _tenancy(room)
    reading = _confirmed_reading(room, tenancy)
    invoices = FakeInvoiceRepository()
    service = InvoiceService(
        FakeTenancyRepository(tenancy),
        FakeMeterReadingRepository(reading),
        invoices,
    )
    payload = InvoiceCreateRequest(
        tenancy_id=tenancy.id,
        billing_month=date(2026, 7, 1),
        meter_reading_id=reading.id,
    )
    service.issue(payload)

    with pytest.raises(HTTPException) as error:
        service.issue(payload)

    assert error.value.status_code == 409


def _room() -> Room:
    return Room(
        id=uuid4(),
        property_id=uuid4(),
        room_number="Room 1",
        default_rent=Decimal("4500.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
    )


def _tenancy(room: Room) -> Tenancy:
    return Tenancy(
        id=uuid4(),
        room_id=room.id,
        room=room,
        start_date=date(2026, 7, 1),
        agreed_rent=Decimal("5000.00"),
        electricity_rate_override=Decimal("11.00"),
        deposit=Decimal("0.00"),
        expected_occupants=1,
        status=TenancyStatus.active,
    )


def _confirmed_reading(room: Room, tenancy: Tenancy) -> MeterReading:
    return MeterReading(
        id=uuid4(),
        room_id=room.id,
        tenancy_id=tenancy.id,
        reading_date=date(2026, 7, 31),
        previous_reading=Decimal("100.000"),
        confirmed_reading=Decimal("125.000"),
        status=MeterReadingStatus.confirmed,
    )
