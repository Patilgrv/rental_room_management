from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.tenancy import Tenancy, TenancyOccupant, TenancyStatus


class TenancyRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, active_only: bool = True) -> list[Tenancy]:
        statement = (
            select(Tenancy)
            .options(
                selectinload(Tenancy.occupants).selectinload(TenancyOccupant.person),
                selectinload(Tenancy.room),
            )
            .order_by(Tenancy.start_date)
        )
        if active_only:
            statement = statement.where(Tenancy.status == TenancyStatus.active)
        return list(self.db.scalars(statement))

    def get(self, tenancy_id: UUID) -> Tenancy | None:
        statement = (
            select(Tenancy)
            .options(
                selectinload(Tenancy.occupants).selectinload(TenancyOccupant.person),
                selectinload(Tenancy.room),
            )
            .where(Tenancy.id == tenancy_id)
        )
        return self.db.scalar(statement)

    def get_active_for_room(self, room_id: UUID) -> Tenancy | None:
        statement = (
            select(Tenancy)
            .options(
                selectinload(Tenancy.occupants).selectinload(TenancyOccupant.person),
                selectinload(Tenancy.room),
            )
            .where(
                Tenancy.room_id == room_id,
                Tenancy.status == TenancyStatus.active,
            )
        )
        return self.db.scalar(statement)

    def add(self, tenancy: Tenancy) -> Tenancy:
        self.db.add(tenancy)
        return tenancy

    def get_occupant(self, tenancy_id: UUID, person_id: UUID) -> TenancyOccupant | None:
        return self.db.get(TenancyOccupant, {"tenancy_id": tenancy_id, "person_id": person_id})

    def add_occupant(self, occupant: TenancyOccupant) -> TenancyOccupant:
        self.db.add(occupant)
        return occupant
