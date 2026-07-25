"""person cloudinary images

Revision ID: 0005_person_cloudinary_images
Revises: 0004_person_identity_details
Create Date: 2026-07-25 00:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0005_person_cloudinary_images"
down_revision: str | None = "0004_person_identity_details"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("persons", sa.Column("photo_public_id", sa.String(length=255)))
    op.add_column("persons", sa.Column("aadhaar_card_image_public_id", sa.String(length=255)))


def downgrade() -> None:
    op.drop_column("persons", "aadhaar_card_image_public_id")
    op.drop_column("persons", "photo_public_id")
