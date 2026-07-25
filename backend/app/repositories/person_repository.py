from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.person import Person


class PersonRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, active_only: bool = True) -> list[Person]:
        statement = select(Person).order_by(Person.full_name)
        if active_only:
            statement = statement.where(Person.active.is_(True))
        return list(self.db.scalars(statement))

    def get(self, person_id: UUID) -> Person | None:
        return self.db.get(Person, person_id)

    def add(self, person: Person) -> Person:
        self.db.add(person)
        return person
