from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.room import Room


class RoomRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, active_only: bool = True) -> list[Room]:
        statement = select(Room).order_by(Room.room_number)
        if active_only:
            statement = statement.where(Room.active.is_(True))
        return list(self.db.scalars(statement))

    def get(self, room_id: UUID) -> Room | None:
        return self.db.get(Room, room_id)

    def get_by_number(self, property_id: UUID, room_number: str) -> Room | None:
        statement = select(Room).where(
            Room.property_id == property_id,
            Room.room_number == room_number,
        )
        return self.db.scalar(statement)

    def add(self, room: Room) -> Room:
        self.db.add(room)
        return room
