from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models.property import Property
from app.models.room import Room
from app.models.user import User, UserRole
from app.repositories.property_repository import PropertyRepository
from app.repositories.room_repository import RoomRepository
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService


def seed_owner(db: Session) -> User:
    settings = get_settings()
    users = UserRepository(db)
    existing = users.get_by_email(settings.owner_email)
    if existing is not None:
        return existing

    auth = AuthService(users, settings)
    user = User(
        email=settings.owner_email.lower(),
        password_hash=auth.hash_password(settings.owner_password),
        role=UserRole.owner,
    )
    users.add(user)
    return user


def seed_property(db: Session) -> Property:
    properties = PropertyRepository(db)
    existing = properties.list_active()
    if existing:
        return existing[0]

    property_ = Property(
        name="Main Rental Property",
        address="Update this address in settings",
        timezone="Asia/Kolkata",
    )
    properties.add(property_)
    db.flush()
    return property_


def seed_rooms(db: Session, property_: Property) -> None:
    rooms = RoomRepository(db)
    defaults = [
        ("Room 1", Decimal("5000.00"), Decimal("10.00")),
        ("Room 2", Decimal("5000.00"), Decimal("10.00")),
        ("Room 3", Decimal("5000.00"), Decimal("10.00")),
    ]

    for room_number, rent, rate in defaults:
        if rooms.get_by_number(property_.id, room_number) is not None:
            continue
        rooms.add(
            Room(
                property_id=property_.id,
                room_number=room_number,
                default_rent=rent,
                electricity_rate=rate,
                billing_day=1,
                due_day=5,
            )
        )


def main() -> None:
    db = SessionLocal()
    try:
        seed_owner(db)
        property_ = seed_property(db)
        seed_rooms(db, property_)
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()
