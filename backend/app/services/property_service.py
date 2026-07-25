from app.models.property import Property
from app.repositories.property_repository import PropertyRepository
from app.schemas.property import PropertyCreate


class PropertyService:
    def __init__(self, properties: PropertyRepository) -> None:
        self.properties = properties

    def list_active(self) -> list[Property]:
        return self.properties.list_active()

    def create(self, payload: PropertyCreate) -> Property:
        property_ = Property(
            name=payload.name,
            address=payload.address,
            timezone=payload.timezone,
        )
        self.properties.add(property_)
        return property_
