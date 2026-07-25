from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import require_owner
from app.db.session import get_db
from app.models.user import User
from app.repositories.meter_reading_repository import MeterReadingRepository
from app.repositories.room_repository import RoomRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.meter_reading import ManualMeterReadingCreate, MeterReadingResponse
from app.services.meter_reading_service import MeterReadingService

router = APIRouter(prefix="/meter-readings")


def get_meter_reading_service(db: Session) -> MeterReadingService:
    return MeterReadingService(
        MeterReadingRepository(db), RoomRepository(db), TenancyRepository(db)
    )


@router.post("/manual", response_model=MeterReadingResponse, status_code=201)
def create_manual_reading(
    payload: ManualMeterReadingCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> MeterReadingResponse:
    reading = get_meter_reading_service(db).create_manual(payload)
    db.commit()
    db.refresh(reading)
    return reading


@router.get("/rooms/{room_id}", response_model=list[MeterReadingResponse])
def list_room_readings(
    room_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> list[MeterReadingResponse]:
    return get_meter_reading_service(db).list_for_room(room_id)


@router.get("/{reading_id}", response_model=MeterReadingResponse)
def get_meter_reading(
    reading_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> MeterReadingResponse:
    return get_meter_reading_service(db).get(reading_id)
