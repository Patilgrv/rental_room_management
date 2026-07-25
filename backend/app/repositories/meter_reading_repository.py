from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.meter_reading import MeterReading, MeterReadingStatus


class MeterReadingRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_room(self, room_id: UUID) -> list[MeterReading]:
        statement = (
            select(MeterReading)
            .where(MeterReading.room_id == room_id)
            .order_by(MeterReading.reading_date.desc(), MeterReading.created_at.desc())
        )
        return list(self.db.scalars(statement))

    def get(self, reading_id: UUID) -> MeterReading | None:
        return self.db.get(MeterReading, reading_id)

    def get_previous_confirmed(self, room_id: UUID, before_date: date) -> MeterReading | None:
        statement = (
            select(MeterReading)
            .where(
                MeterReading.room_id == room_id,
                MeterReading.status == MeterReadingStatus.confirmed,
                MeterReading.reading_date < before_date,
            )
            .order_by(MeterReading.reading_date.desc(), MeterReading.created_at.desc())
            .limit(1)
        )
        return self.db.scalar(statement)

    def add(self, reading: MeterReading) -> MeterReading:
        self.db.add(reading)
        return reading
