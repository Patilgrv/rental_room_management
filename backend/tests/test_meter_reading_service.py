from datetime import date
from decimal import Decimal
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.models.meter_reading import MeterReading, MeterReadingStatus
from app.models.room import Room
from app.models.tenancy import Tenancy, TenancyStatus
from app.schemas.meter_reading import ImageMeterReadingCreate, ManualMeterReadingCreate
from app.services.image_storage_service import StoredImage
from app.services.meter_ocr_service import OcrMeterReadingResult, extract_largest_decimal
from app.services.meter_reading_service import MeterReadingService


class FakeMeterReadingRepository:
    def __init__(self) -> None:
        self.readings: list[MeterReading] = []

    def list_for_room(self, room_id):
        return [reading for reading in self.readings if reading.room_id == room_id]

    def get(self, reading_id):
        return next((reading for reading in self.readings if reading.id == reading_id), None)

    def get_previous_confirmed(self, room_id, before_date):
        candidates = [
            reading
            for reading in self.readings
            if reading.room_id == room_id
            and reading.status == MeterReadingStatus.confirmed
            and reading.reading_date < before_date
        ]
        return max(candidates, key=lambda reading: reading.reading_date, default=None)

    def add(self, reading: MeterReading) -> MeterReading:
        self.readings.append(reading)
        return reading


class FakeRoomRepository:
    def __init__(self, room: Room | None) -> None:
        self.room = room

    def get(self, room_id):
        if self.room is not None and self.room.id == room_id:
            return self.room
        return None


class FakeTenancyRepository:
    def __init__(self, tenancy: Tenancy | None) -> None:
        self.tenancy = tenancy

    def get(self, tenancy_id):
        if self.tenancy is not None and self.tenancy.id == tenancy_id:
            return self.tenancy
        return None


class FakeImageStorage:
    def upload_meter_reading_image(self, room_id, file):
        return StoredImage(
            url=f"https://res.cloudinary.com/demo/meter/{room_id}.jpg",
            public_id=f"meter/{room_id}",
        )


class FakeOcrService:
    def extract_reading(self, file):
        return OcrMeterReadingResult(
            raw_text="reading 456.700",
            reading=Decimal("456.700"),
            confidence=Decimal("75.00"),
        )


def test_manual_reading_uses_previous_confirmed_reading() -> None:
    room = _room()
    tenancy = _tenancy(room.id)
    readings = FakeMeterReadingRepository()
    readings.add(
        MeterReading(
            id=uuid4(),
            room_id=room.id,
            tenancy_id=tenancy.id,
            reading_date=date(2026, 6, 30),
            previous_reading=Decimal("0.000"),
            confirmed_reading=Decimal("100.000"),
            status=MeterReadingStatus.confirmed,
        )
    )
    service = MeterReadingService(
        readings, FakeRoomRepository(room), FakeTenancyRepository(tenancy)
    )

    reading = service.create_manual(
        ManualMeterReadingCreate(
            room_id=room.id,
            tenancy_id=tenancy.id,
            reading_date=date(2026, 7, 31),
            confirmed_reading=Decimal("125.000"),
        )
    )

    assert reading.previous_reading == Decimal("100.000")
    assert reading.status == MeterReadingStatus.confirmed


def test_manual_reading_rejects_current_below_previous() -> None:
    room = _room()
    tenancy = _tenancy(room.id)
    readings = FakeMeterReadingRepository()
    readings.add(
        MeterReading(
            id=uuid4(),
            room_id=room.id,
            tenancy_id=tenancy.id,
            reading_date=date(2026, 6, 30),
            previous_reading=Decimal("0.000"),
            confirmed_reading=Decimal("100.000"),
            status=MeterReadingStatus.confirmed,
        )
    )
    service = MeterReadingService(
        readings, FakeRoomRepository(room), FakeTenancyRepository(tenancy)
    )

    with pytest.raises(HTTPException) as error:
        service.create_manual(
            ManualMeterReadingCreate(
                room_id=room.id,
                tenancy_id=tenancy.id,
                reading_date=date(2026, 7, 31),
                confirmed_reading=Decimal("99.999"),
            )
        )

    assert error.value.status_code == 400


def test_image_reading_creates_draft_with_ocr_value_and_image() -> None:
    room = _room()
    tenancy = _tenancy(room.id)
    readings = FakeMeterReadingRepository()
    service = MeterReadingService(
        readings, FakeRoomRepository(room), FakeTenancyRepository(tenancy)
    )

    reading = service.create_from_image(
        ImageMeterReadingCreate(
            room_id=room.id,
            tenancy_id=tenancy.id,
            reading_date=date(2026, 7, 31),
        ),
        file=object(),
        image_storage=FakeImageStorage(),
        ocr=FakeOcrService(),
    )

    assert reading.status == MeterReadingStatus.draft
    assert reading.ocr_reading == Decimal("456.700")
    assert reading.confirmed_reading is None
    assert reading.image_key == f"https://res.cloudinary.com/demo/meter/{room.id}.jpg"


def test_extract_largest_decimal_from_ocr_text() -> None:
    assert extract_largest_decimal("kwh 00123.450 total 99") == Decimal("123.450")


def _room() -> Room:
    return Room(
        id=uuid4(),
        property_id=uuid4(),
        room_number="Room 1",
        default_rent=Decimal("5000.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
        active=True,
    )


def _tenancy(room_id) -> Tenancy:
    return Tenancy(
        id=uuid4(),
        room_id=room_id,
        start_date=date(2026, 7, 1),
        agreed_rent=Decimal("5000.00"),
        deposit=Decimal("0.00"),
        expected_occupants=1,
        status=TenancyStatus.active,
    )
