from datetime import UTC, datetime
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status

from app.models.meter_reading import MeterReading, MeterReadingStatus
from app.models.tenancy import TenancyStatus
from app.repositories.meter_reading_repository import MeterReadingRepository
from app.repositories.room_repository import RoomRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.meter_reading import ImageMeterReadingCreate, ManualMeterReadingCreate
from app.services.image_storage_service import CloudinaryImageStorage
from app.services.meter_ocr_service import MeterOcrService


class MeterReadingService:
    def __init__(
        self,
        readings: MeterReadingRepository,
        rooms: RoomRepository,
        tenancies: TenancyRepository,
    ) -> None:
        self.readings = readings
        self.rooms = rooms
        self.tenancies = tenancies

    def list_for_room(self, room_id: UUID) -> list[MeterReading]:
        room = self.rooms.get(room_id)
        if room is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")
        return self.readings.list_for_room(room_id)

    def get(self, reading_id: UUID) -> MeterReading:
        reading = self.readings.get(reading_id)
        if reading is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Meter reading not found"
            )
        return reading

    def create_manual(self, payload: ManualMeterReadingCreate) -> MeterReading:
        self._validate_room_tenancy(payload.room_id, payload.tenancy_id)
        previous_value = self._previous_reading(payload.room_id, payload.reading_date)

        if payload.confirmed_reading < previous_value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current reading cannot be below previous confirmed reading",
            )

        reading = MeterReading(
            room_id=payload.room_id,
            tenancy_id=payload.tenancy_id,
            reading_date=payload.reading_date,
            previous_reading=previous_value,
            confirmed_reading=payload.confirmed_reading,
            status=MeterReadingStatus.confirmed,
            confirmed_at=datetime.now(UTC),
        )
        self.readings.add(reading)
        return reading

    def create_from_image(
        self,
        payload: ImageMeterReadingCreate,
        file,
        image_storage: CloudinaryImageStorage,
        ocr: MeterOcrService,
    ) -> MeterReading:
        self._validate_room_tenancy(payload.room_id, payload.tenancy_id)
        previous_value = self._previous_reading(payload.room_id, payload.reading_date)
        ocr_result = ocr.extract_reading(file)
        stored_image = image_storage.upload_meter_reading_image(payload.room_id, file)

        reading = MeterReading(
            room_id=payload.room_id,
            tenancy_id=payload.tenancy_id,
            reading_date=payload.reading_date,
            previous_reading=previous_value,
            ocr_reading=ocr_result.reading,
            image_key=stored_image.url,
            confidence=ocr_result.confidence,
            status=MeterReadingStatus.draft,
        )
        self.readings.add(reading)
        return reading

    def _validate_room_tenancy(self, room_id: UUID, tenancy_id: UUID) -> None:
        room = self.rooms.get(room_id)
        if room is None or not room.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Room is not active"
            )

        tenancy = self.tenancies.get(tenancy_id)
        if tenancy is None or tenancy.status != TenancyStatus.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Tenancy is not active"
            )
        if tenancy.room_id != room_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Tenancy does not belong to room"
            )

    def _previous_reading(self, room_id: UUID, reading_date) -> Decimal:
        previous = self.readings.get_previous_confirmed(room_id, reading_date)
        return (
            previous.confirmed_reading
            if previous is not None and previous.confirmed_reading is not None
            else Decimal("0.000")
        )
