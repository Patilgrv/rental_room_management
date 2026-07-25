from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.property import Property


class PropertyRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_active(self) -> list[Property]:
        statement = select(Property).where(Property.active.is_(True)).order_by(Property.name)
        return list(self.db.scalars(statement))

    def get(self, property_id: UUID) -> Property | None:
        return self.db.get(Property, property_id)

    def add(self, property_: Property) -> Property:
        self.db.add(property_)
        return property_
