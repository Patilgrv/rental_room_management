from uuid import UUID

from fastapi import HTTPException, status

from app.models.room import Room
from app.repositories.property_repository import PropertyRepository
from app.repositories.room_repository import RoomRepository
from app.schemas.room import RoomCreate, RoomUpdate


class RoomService:
    def __init__(self, rooms: RoomRepository, properties: PropertyRepository) -> None:
        self.rooms = rooms
        self.properties = properties

    def list(self, active_only: bool = True) -> list[Room]:
        return self.rooms.list(active_only=active_only)

    def get(self, room_id: UUID) -> Room:
        room = self.rooms.get(room_id)
        if room is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")
        return room

    def create(self, payload: RoomCreate) -> Room:
        property_ = self.properties.get(payload.property_id)
        if property_ is None or not property_.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Property is not active"
            )

        existing = self.rooms.get_by_number(payload.property_id, payload.room_number)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="Room number already exists"
            )

        room = Room(
            property_id=payload.property_id,
            room_number=payload.room_number,
            default_rent=payload.default_rent,
            electricity_rate=payload.electricity_rate,
            billing_day=payload.billing_day,
            due_day=payload.due_day,
        )
        self.rooms.add(room)
        return room

    def update(self, room_id: UUID, payload: RoomUpdate) -> Room:
        room = self.get(room_id)
        updates = payload.model_dump(exclude_unset=True)

        if "room_number" in updates:
            existing = self.rooms.get_by_number(room.property_id, updates["room_number"])
            if existing is not None and existing.id != room.id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT, detail="Room number already exists"
                )

        for field, value in updates.items():
            setattr(room, field, value)

        return room
