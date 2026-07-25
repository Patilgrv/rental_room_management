from datetime import date
from decimal import Decimal
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.models.person import Person
from app.models.room import Room
from app.models.tenancy import Tenancy, TenancyOccupant, TenancyStatus
from app.schemas.tenancy import OccupantCreate, TenancyCreate
from app.services.tenancy_service import TenancyService


class FakeTenancyRepository:
    def __init__(self) -> None:
        self.tenancies: list[Tenancy] = []

    def list(self, active_only: bool = True) -> list[Tenancy]:
        if active_only:
            return [tenancy for tenancy in self.tenancies if tenancy.status == TenancyStatus.active]
        return self.tenancies

    def get(self, tenancy_id):
        return next((tenancy for tenancy in self.tenancies if tenancy.id == tenancy_id), None)

    def get_active_for_room(self, room_id):
        return next(
            (
                tenancy
                for tenancy in self.tenancies
                if tenancy.room_id == room_id and tenancy.status == TenancyStatus.active
            ),
            None,
        )

    def add(self, tenancy: Tenancy) -> Tenancy:
        self.tenancies.append(tenancy)
        return tenancy

    def get_occupant(self, tenancy_id, person_id):
        tenancy = self.get(tenancy_id)
        if tenancy is None:
            return None
        return next(
            (occupant for occupant in tenancy.occupants if occupant.person_id == person_id), None
        )

    def add_occupant(self, occupant):
        tenancy = self.get(occupant.tenancy_id)
        if tenancy is not None:
            tenancy.occupants.append(occupant)
        return occupant


class FakeRoomRepository:
    def __init__(self, room: Room | None) -> None:
        self.room = room

    def get(self, room_id):
        if self.room is not None and self.room.id == room_id:
            return self.room
        return None


class FakePersonRepository:
    def __init__(self, person: Person | None) -> None:
        self.person = person

    def get(self, person_id):
        if self.person is not None and self.person.id == person_id:
            return self.person
        return None


def test_create_tenancy_rejects_existing_active_tenancy_for_room() -> None:
    room = Room(
        id=uuid4(),
        property_id=uuid4(),
        room_number="Room 1",
        default_rent=Decimal("5000.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
        active=True,
    )
    tenancies = FakeTenancyRepository()
    tenancies.add(
        Tenancy(
            id=uuid4(),
            room_id=room.id,
            start_date=date(2026, 7, 1),
            agreed_rent=Decimal("5000.00"),
            deposit=Decimal("0.00"),
            expected_occupants=1,
            status=TenancyStatus.active,
        )
    )
    service = TenancyService(tenancies, FakeRoomRepository(room), FakePersonRepository(None))

    with pytest.raises(HTTPException) as error:
        service.create(
            TenancyCreate(
                room_id=room.id,
                start_date=date(2026, 8, 1),
                agreed_rent=Decimal("5000.00"),
            )
        )

    assert error.value.status_code == 409


def test_add_primary_occupant_replaces_existing_primary() -> None:
    room = Room(
        id=uuid4(),
        property_id=uuid4(),
        room_number="Room 1",
        default_rent=Decimal("5000.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
        active=True,
    )
    person = Person(id=uuid4(), full_name="Primary Tenant", active=True)
    tenancy = Tenancy(
        id=uuid4(),
        room_id=room.id,
        start_date=date(2026, 7, 1),
        agreed_rent=Decimal("5000.00"),
        deposit=Decimal("0.00"),
        expected_occupants=1,
        status=TenancyStatus.active,
    )
    tenancies = FakeTenancyRepository()
    tenancies.add(tenancy)
    service = TenancyService(tenancies, FakeRoomRepository(room), FakePersonRepository(person))

    occupant = service.add_occupant(
        tenancy.id,
        OccupantCreate(person_id=person.id, role="primary", joined_date=date(2026, 7, 1)),
    )

    assert occupant.role == "primary"
    assert occupant.rent_responsible is False


def test_get_active_for_room_returns_current_tenancy() -> None:
    room = Room(
        id=uuid4(),
        property_id=uuid4(),
        room_number="Room 1",
        default_rent=Decimal("5000.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
        active=True,
    )
    active_tenancy = Tenancy(
        id=uuid4(),
        room_id=room.id,
        start_date=date(2026, 7, 1),
        agreed_rent=Decimal("5000.00"),
        deposit=Decimal("0.00"),
        expected_occupants=2,
        status=TenancyStatus.active,
    )
    tenancies = FakeTenancyRepository()
    tenancies.add(active_tenancy)
    service = TenancyService(tenancies, FakeRoomRepository(room), FakePersonRepository(None))

    tenancy = service.get_active_for_room(room.id)

    assert tenancy == active_tenancy


def test_end_tenancy_marks_active_occupants_left() -> None:
    room = Room(
        id=uuid4(),
        property_id=uuid4(),
        room_number="Room 1",
        default_rent=Decimal("5000.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
        active=True,
    )
    person = Person(id=uuid4(), full_name="Tenant", active=True)
    tenancy = Tenancy(
        id=uuid4(),
        room_id=room.id,
        start_date=date(2026, 7, 1),
        agreed_rent=Decimal("5000.00"),
        deposit=Decimal("0.00"),
        expected_occupants=1,
        status=TenancyStatus.active,
    )
    tenancy.occupants.append(
        TenancyOccupant(
            tenancy_id=tenancy.id,
            person_id=person.id,
            joined_date=date(2026, 7, 1),
        )
    )
    tenancies = FakeTenancyRepository()
    tenancies.add(tenancy)
    service = TenancyService(tenancies, FakeRoomRepository(room), FakePersonRepository(person))

    ended = service.end(tenancy.id, date(2026, 8, 1))

    assert ended.status == TenancyStatus.ended
    assert ended.occupants[0].left_date == date(2026, 8, 1)
