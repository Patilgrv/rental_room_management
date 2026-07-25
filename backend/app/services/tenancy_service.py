from datetime import date
from uuid import UUID

from fastapi import HTTPException, status

from app.models.tenancy import OccupantRole, Tenancy, TenancyOccupant, TenancyStatus
from app.repositories.person_repository import PersonRepository
from app.repositories.room_repository import RoomRepository
from app.repositories.tenancy_repository import TenancyRepository
from app.schemas.tenancy import OccupantCreate, OccupantUpdate, TenancyCreate, TenancyUpdate


class TenancyService:
    def __init__(
        self,
        tenancies: TenancyRepository,
        rooms: RoomRepository,
        people: PersonRepository,
    ) -> None:
        self.tenancies = tenancies
        self.rooms = rooms
        self.people = people

    def list(self, active_only: bool = True) -> list[Tenancy]:
        return self.tenancies.list(active_only=active_only)

    def get(self, tenancy_id: UUID) -> Tenancy:
        tenancy = self.tenancies.get(tenancy_id)
        if tenancy is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tenancy not found")
        return tenancy

    def get_active_for_room(self, room_id: UUID) -> Tenancy | None:
        room = self.rooms.get(room_id)
        if room is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")
        return self.tenancies.get_active_for_room(room_id)

    def create(self, payload: TenancyCreate) -> Tenancy:
        room = self.rooms.get(payload.room_id)
        if room is None or not room.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Room is not active"
            )

        active_tenancy = self.tenancies.get_active_for_room(payload.room_id)
        if active_tenancy is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Room already has an active tenancy",
            )

        tenancy = Tenancy(
            room_id=payload.room_id,
            start_date=payload.start_date,
            agreed_rent=payload.agreed_rent,
            electricity_rate_override=payload.electricity_rate_override,
            deposit=payload.deposit,
            expected_occupants=payload.expected_occupants,
            status=TenancyStatus.active,
        )
        self.tenancies.add(tenancy)

        if payload.primary_person_id is not None:
            self._ensure_active_person(payload.primary_person_id)
            tenancy.occupants.append(
                TenancyOccupant(
                    person_id=payload.primary_person_id,
                    role=OccupantRole.primary,
                    joined_date=payload.start_date,
                    rent_responsible=True,
                )
            )

        return tenancy

    def update(self, tenancy_id: UUID, payload: TenancyUpdate) -> Tenancy:
        tenancy = self.get(tenancy_id)
        if tenancy.status != TenancyStatus.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Tenancy is not active"
            )

        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(tenancy, field, value)
        return tenancy

    def end(self, tenancy_id: UUID, end_date: date) -> Tenancy:
        tenancy = self.get(tenancy_id)
        if end_date < tenancy.start_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="End date before start date"
            )
        tenancy.end_date = end_date
        tenancy.status = TenancyStatus.ended
        for occupant in tenancy.occupants:
            if occupant.left_date is None:
                occupant.left_date = end_date
        return tenancy

    def add_occupant(self, tenancy_id: UUID, payload: OccupantCreate) -> TenancyOccupant:
        tenancy = self.get(tenancy_id)
        if tenancy.status != TenancyStatus.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Tenancy is not active"
            )

        self._ensure_active_person(payload.person_id)
        existing = self.tenancies.get_occupant(tenancy_id, payload.person_id)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="Occupant already exists"
            )

        if payload.role == OccupantRole.primary.value:
            self._clear_primary_occupants(tenancy)

        occupant = TenancyOccupant(
            tenancy_id=tenancy_id,
            person_id=payload.person_id,
            role=OccupantRole(payload.role),
            relationship=payload.relationship,
            joined_date=payload.joined_date,
            rent_responsible=payload.rent_responsible,
        )
        self.tenancies.add_occupant(occupant)
        return occupant

    def update_occupant(
        self,
        tenancy_id: UUID,
        person_id: UUID,
        payload: OccupantUpdate,
    ) -> TenancyOccupant:
        tenancy = self.get(tenancy_id)
        occupant = self.tenancies.get_occupant(tenancy_id, person_id)
        if occupant is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Occupant not found")

        updates = payload.model_dump(exclude_unset=True)
        if updates.get("role") == OccupantRole.primary.value:
            self._clear_primary_occupants(tenancy)

        for field, value in updates.items():
            if field == "role" and value is not None:
                value = OccupantRole(value)
            setattr(occupant, field, value)
        return occupant

    def _ensure_active_person(self, person_id: UUID) -> None:
        person = self.people.get(person_id)
        if person is None or not person.active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Person is not active"
            )

    def _clear_primary_occupants(self, tenancy: Tenancy) -> None:
        for occupant in tenancy.occupants:
            if occupant.role == OccupantRole.primary:
                occupant.role = OccupantRole.occupant
