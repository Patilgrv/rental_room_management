from uuid import UUID

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.api.dependencies import require_owner
from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.models.user import User
from app.repositories.person_repository import PersonRepository
from app.schemas.person import PersonCreate, PersonResponse, PersonUpdate
from app.services.image_storage_service import CloudinaryImageStorage
from app.services.person_service import PersonService

router = APIRouter(prefix="/people")


def get_person_service(
    db: Session,
    settings: Settings | None = None,
) -> PersonService:
    return PersonService(
        PersonRepository(db),
        CloudinaryImageStorage(settings or get_settings()),
    )


@router.get("", response_model=list[PersonResponse])
def list_people(
    active_only: bool = True,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> list[PersonResponse]:
    return get_person_service(db).list(active_only=active_only)


@router.post("", response_model=PersonResponse, status_code=201)
def create_person(
    payload: PersonCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> PersonResponse:
    person = get_person_service(db).create(payload)
    db.commit()
    db.refresh(person)
    return person


@router.get("/{person_id}", response_model=PersonResponse)
def get_person(
    person_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> PersonResponse:
    return get_person_service(db).get(person_id)


@router.patch("/{person_id}", response_model=PersonResponse)
def update_person(
    person_id: UUID,
    payload: PersonUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> PersonResponse:
    person = get_person_service(db).update(person_id, payload)
    db.commit()
    db.refresh(person)
    return person


@router.post("/{person_id}/photo", response_model=PersonResponse)
async def upload_person_photo(
    person_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: User = Depends(require_owner),
) -> PersonResponse:
    person = get_person_service(db, settings).upload_photo(person_id, file)
    db.commit()
    db.refresh(person)
    return person


@router.post("/{person_id}/aadhaar-card", response_model=PersonResponse)
async def upload_person_aadhaar_card(
    person_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: User = Depends(require_owner),
) -> PersonResponse:
    person = get_person_service(db, settings).upload_aadhaar_card(person_id, file)
    db.commit()
    db.refresh(person)
    return person
