from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import require_owner
from app.db.session import get_db
from app.models.user import User
from app.repositories.person_repository import PersonRepository
from app.repositories.property_repository import PropertyRepository
from app.repositories.room_repository import RoomRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.room import RoomBillingContext, RoomCreate, RoomResponse, RoomUpdate
from app.schemas.tenancy import TenancyWithOccupantsResponse
from app.services.room_service import RoomService
from app.services.tenancy_service import TenancyService

router = APIRouter(prefix="/rooms")


def get_room_service(db: Session) -> RoomService:
    return RoomService(RoomRepository(db), PropertyRepository(db))


def get_tenancy_service(db: Session) -> TenancyService:
    return TenancyService(TenancyRepository(db), RoomRepository(db), PersonRepository(db))


@router.get("", response_model=list[RoomResponse])
def list_rooms(
    active_only: bool = True,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> list[RoomResponse]:
    return get_room_service(db).list(active_only=active_only)


@router.post("", response_model=RoomResponse, status_code=201)
def create_room(
    payload: RoomCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> RoomResponse:
    room = get_room_service(db).create(payload)
    db.commit()
    db.refresh(room)
    return room


@router.get("/{room_id}/active-tenancy", response_model=TenancyWithOccupantsResponse | None)
def get_active_tenancy(
    room_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> TenancyWithOccupantsResponse | None:
    return get_tenancy_service(db).get_active_for_room(room_id)


@router.get("/{room_id}", response_model=RoomResponse)
def get_room(
    room_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> RoomResponse:
    return get_room_service(db).get(room_id)


@router.patch("/{room_id}", response_model=RoomResponse)
def update_room(
    room_id: UUID,
    payload: RoomUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> RoomResponse:
    room = get_room_service(db).update(room_id, payload)
    db.commit()
    db.refresh(room)
    return room


@router.get("/{room_id}/billing-context", response_model=RoomBillingContext)
def get_billing_context(
    room_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> RoomBillingContext:
    room = get_room_service(db).get(room_id)
    return RoomBillingContext(
        room=room,
        effective_rent=room.default_rent,
        effective_electricity_rate=room.electricity_rate,
        billing_day=room.billing_day,
        due_day=room.due_day,
    )
