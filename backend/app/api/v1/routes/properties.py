from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import require_owner
from app.db.session import get_db
from app.models.user import User
from app.repositories.property_repository import PropertyRepository
from app.schemas.property import PropertyCreate, PropertyResponse
from app.services.property_service import PropertyService

router = APIRouter(prefix="/properties")


@router.get("", response_model=list[PropertyResponse])
def list_properties(
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> list[PropertyResponse]:
    service = PropertyService(PropertyRepository(db))
    return service.list_active()


@router.post("", response_model=PropertyResponse, status_code=201)
def create_property(
    payload: PropertyCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_owner),
) -> PropertyResponse:
    service = PropertyService(PropertyRepository(db))
    property_ = service.create(payload)
    db.commit()
    db.refresh(property_)
    return property_
