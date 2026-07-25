from decimal import Decimal
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.models.property import Property
from app.models.room import Room
from app.schemas.room import RoomCreate, RoomUpdate
from app.services.room_service import RoomService


class FakePropertyRepository:
    def __init__(self, property_: Property | None) -> None:
        self.property_ = property_

    def get(self, property_id):
        if self.property_ is not None and self.property_.id == property_id:
            return self.property_
        return None


class FakeRoomRepository:
    def __init__(self) -> None:
        self.rooms: list[Room] = []

    def list(self, active_only: bool = True) -> list[Room]:
        if active_only:
            return [room for room in self.rooms if room.active]
        return self.rooms

    def get(self, room_id):
        return next((room for room in self.rooms if room.id == room_id), None)

    def get_by_number(self, property_id, room_number: str):
        return next(
            (
                room
                for room in self.rooms
                if room.property_id == property_id and room.room_number == room_number
            ),
            None,
        )

    def add(self, room: Room) -> Room:
        self.rooms.append(room)
        return room


def test_create_room_requires_active_property() -> None:
    rooms = FakeRoomRepository()
    service = RoomService(rooms, FakePropertyRepository(property_=None))

    with pytest.raises(HTTPException) as error:
        service.create(
            RoomCreate(
                property_id=uuid4(),
                room_number="Room 1",
                default_rent=Decimal("5000.00"),
                electricity_rate=Decimal("10.00"),
                billing_day=1,
                due_day=5,
            )
        )

    assert error.value.status_code == 400


def test_create_room_rejects_duplicate_number_for_property() -> None:
    property_ = Property(
        id=uuid4(),
        name="Main",
        address="Address",
        timezone="Asia/Kolkata",
        active=True,
    )
    rooms = FakeRoomRepository()
    rooms.add(
        Room(
            id=uuid4(),
            property_id=property_.id,
            room_number="Room 1",
            default_rent=Decimal("5000.00"),
            electricity_rate=Decimal("10.00"),
            billing_day=1,
            due_day=5,
            active=True,
        )
    )
    service = RoomService(rooms, FakePropertyRepository(property_))

    with pytest.raises(HTTPException) as error:
        service.create(
            RoomCreate(
                property_id=property_.id,
                room_number="Room 1",
                default_rent=Decimal("5500.00"),
                electricity_rate=Decimal("10.00"),
                billing_day=1,
                due_day=5,
            )
        )

    assert error.value.status_code == 409


def test_update_room_changes_only_provided_fields() -> None:
    property_ = Property(
        id=uuid4(),
        name="Main",
        address="Address",
        timezone="Asia/Kolkata",
        active=True,
    )
    room = Room(
        id=uuid4(),
        property_id=property_.id,
        room_number="Room 1",
        default_rent=Decimal("5000.00"),
        electricity_rate=Decimal("10.00"),
        billing_day=1,
        due_day=5,
        active=True,
    )
    rooms = FakeRoomRepository()
    rooms.add(room)
    service = RoomService(rooms, FakePropertyRepository(property_))

    updated = service.update(room.id, RoomUpdate(default_rent=Decimal("5250.00")))

    assert updated.default_rent == Decimal("5250.00")
    assert updated.room_number == "Room 1"
    assert updated.electricity_rate == Decimal("10.00")
