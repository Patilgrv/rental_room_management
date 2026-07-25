from uuid import UUID

from fastapi import HTTPException, status

from app.models.person import Person
from app.repositories.person_repository import PersonRepository
from app.schemas.person import PersonCreate, PersonUpdate


class PersonService:
    def __init__(self, people: PersonRepository) -> None:
        self.people = people

    def list(self, active_only: bool = True) -> list[Person]:
        return self.people.list(active_only=active_only)

    def get(self, person_id: UUID) -> Person:
        person = self.people.get(person_id)
        if person is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Person not found")
        return person

    def create(self, payload: PersonCreate) -> Person:
        person = Person(
            full_name=payload.full_name,
            phone=payload.phone,
            email=str(payload.email) if payload.email is not None else None,
        )
        self.people.add(person)
        return person

    def update(self, person_id: UUID, payload: PersonUpdate) -> Person:
        person = self.get(person_id)
        updates = payload.model_dump(exclude_unset=True)
        if "email" in updates and updates["email"] is not None:
            updates["email"] = str(updates["email"])
        for field, value in updates.items():
            setattr(person, field, value)
        return person
