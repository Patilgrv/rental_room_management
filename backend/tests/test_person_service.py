from app.schemas.person import PersonCreate, PersonUpdate
from app.services.person_service import PersonService


class FakePersonRepository:
    def __init__(self) -> None:
        self.people = []

    def list(self, active_only: bool = True):
        if active_only:
            return [person for person in self.people if person.active]
        return self.people

    def get(self, person_id):
        return next((person for person in self.people if person.id == person_id), None)

    def add(self, person):
        self.people.append(person)
        return person


def test_create_person_saves_tenant_identity_details() -> None:
    people = FakePersonRepository()
    service = PersonService(people)

    person = service.create(
        PersonCreate(
            full_name="Rahul Sharma",
            phone="9876543210",
            email="rahul@example.com",
            emergency_contact_name="Amit Sharma",
            emergency_contact_phone="9123456780",
            aadhaar_number="123456789012",
            photo_url="/uploads/tenants/rahul-photo.jpg",
            aadhaar_card_image_url="/uploads/tenants/rahul-aadhaar.jpg",
        )
    )

    assert person.full_name == "Rahul Sharma"
    assert person.phone == "9876543210"
    assert person.email == "rahul@example.com"
    assert person.emergency_contact_name == "Amit Sharma"
    assert person.emergency_contact_phone == "9123456780"
    assert person.aadhaar_number == "123456789012"
    assert person.photo_url == "/uploads/tenants/rahul-photo.jpg"
    assert person.aadhaar_card_image_url == "/uploads/tenants/rahul-aadhaar.jpg"


def test_update_person_can_change_emergency_contact_details() -> None:
    people = FakePersonRepository()
    service = PersonService(people)
    person = service.create(PersonCreate(full_name="Rahul Sharma"))

    updated = service.update(
        person.id,
        PersonUpdate(
            emergency_contact_name="Updated Contact",
            emergency_contact_phone="9000000000",
        ),
    )

    assert updated.emergency_contact_name == "Updated Contact"
    assert updated.emergency_contact_phone == "9000000000"
