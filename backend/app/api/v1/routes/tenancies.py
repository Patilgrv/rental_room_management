from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import require_owner
from app.db.session import get_db
from app.models.user import User
from app.repositories.person_repository import PersonRepository
from app.repositories.room_repository import RoomRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.tenancy import (
    OccupantCreate,
    OccupantResponse,
    OccupantUpdate,
    TenancyCreate,
    TenancyEndRequest,
    TenancyResponse,
    TenancyUpdate,
    TenancyWithOccupantsResponse,
)
from app.services.tenancy_service import TenancyService

router = APIRouter(prefix="/tenancies")


def get_tenancy_service(db: Session) -> TenancyService:
    return TenancyService(TenancyRepository(db), RoomRepository(db), PersonRepository(db))


@router.get("", response_model=list[TenancyWithOccupantsResponse])
def list_tenancies(
    active_only: bool = True,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> list[TenancyWithOccupantsResponse]:
    return get_tenancy_service(db).list(active_only=active_only)


@router.post("", response_model=TenancyWithOccupantsResponse, status_code=201)
def create_tenancy(
    payload: TenancyCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> TenancyWithOccupantsResponse:
    tenancy = get_tenancy_service(db).create(payload)
    db.commit()
    db.refresh(tenancy)
    return tenancy


@router.get("/{tenancy_id}", response_model=TenancyWithOccupantsResponse)
def get_tenancy(
    tenancy_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> TenancyWithOccupantsResponse:
    return get_tenancy_service(db).get(tenancy_id)


@router.patch("/{tenancy_id}", response_model=TenancyResponse)
def update_tenancy(
    tenancy_id: UUID,
    payload: TenancyUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> TenancyResponse:
    tenancy = get_tenancy_service(db).update(tenancy_id, payload)
    db.commit()
    db.refresh(tenancy)
    return tenancy


@router.post("/{tenancy_id}/end", response_model=TenancyResponse)
def end_tenancy(
    tenancy_id: UUID,
    payload: TenancyEndRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> TenancyResponse:
    tenancy = get_tenancy_service(db).end(tenancy_id, payload.end_date)
    db.commit()
    db.refresh(tenancy)
    return tenancy


@router.get("/{tenancy_id}/occupants", response_model=list[OccupantResponse])
def list_occupants(
    tenancy_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> list[OccupantResponse]:
    return get_tenancy_service(db).get(tenancy_id).occupants


@router.post("/{tenancy_id}/occupants", response_model=OccupantResponse, status_code=201)
def add_occupant(
    tenancy_id: UUID,
    payload: OccupantCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> OccupantResponse:
    occupant = get_tenancy_service(db).add_occupant(tenancy_id, payload)
    db.commit()
    db.refresh(occupant)
    return occupant


@router.patch("/{tenancy_id}/occupants/{person_id}", response_model=OccupantResponse)
def update_occupant(
    tenancy_id: UUID,
    person_id: UUID,
    payload: OccupantUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> OccupantResponse:
    occupant = get_tenancy_service(db).update_occupant(tenancy_id, person_id, payload)
    db.commit()
    db.refresh(occupant)
    return occupant
