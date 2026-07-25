"""person identity details

Revision ID: 0004_person_identity_details
Revises: 0003_meter_readings
Create Date: 2026-07-25 00:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0004_person_identity_details"
down_revision: str | None = "0003_meter_readings"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("persons", sa.Column("emergency_contact_name", sa.String(length=160)))
    op.add_column("persons", sa.Column("emergency_contact_phone", sa.String(length=40)))
    op.add_column("persons", sa.Column("aadhaar_number", sa.String(length=20)))
    op.add_column("persons", sa.Column("photo_url", sa.String(length=500)))
    op.add_column("persons", sa.Column("aadhaar_card_image_url", sa.String(length=500)))


def downgrade() -> None:
    op.drop_column("persons", "aadhaar_card_image_url")
    op.drop_column("persons", "photo_url")
    op.drop_column("persons", "aadhaar_number")
    op.drop_column("persons", "emergency_contact_phone")
    op.drop_column("persons", "emergency_contact_name")
