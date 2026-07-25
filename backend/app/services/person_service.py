from uuid import UUID

from fastapi import HTTPException, status

from app.models.person import Person
from app.repositories.person_repository import PersonRepository
from app.schemas.person import PersonCreate, PersonUpdate
from app.services.image_storage_service import CloudinaryImageStorage, PersonImageKind


class PersonService:
    def __init__(
        self,
        people: PersonRepository,
        image_storage: CloudinaryImageStorage | None = None,
    ) -> None:
        self.people = people
        self.image_storage = image_storage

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
            emergency_contact_name=payload.emergency_contact_name,
            emergency_contact_phone=payload.emergency_contact_phone,
            aadhaar_number=payload.aadhaar_number,
            photo_url=payload.photo_url,
            aadhaar_card_image_url=payload.aadhaar_card_image_url,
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

    def upload_photo(self, person_id: UUID, file) -> Person:
        person = self.get(person_id)
        storage = self._image_storage()
        image = storage.upload_person_image(person_id, file, PersonImageKind.photo)
        person.photo_url = image.url
        person.photo_public_id = image.public_id
        return person

    def upload_aadhaar_card(self, person_id: UUID, file) -> Person:
        person = self.get(person_id)
        storage = self._image_storage()
        image = storage.upload_person_image(person_id, file, PersonImageKind.aadhaar_card)
        person.aadhaar_card_image_url = image.url
        person.aadhaar_card_image_public_id = image.public_id
        return person

    def _image_storage(self) -> CloudinaryImageStorage:
        if self.image_storage is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Image storage is not configured",
            )
        return self.image_storage
