from dataclasses import dataclass
from enum import StrEnum
from uuid import UUID

import cloudinary
import cloudinary.uploader
from fastapi import HTTPException, UploadFile, status

from app.core.config import Settings


class PersonImageKind(StrEnum):
    photo = "photo"
    aadhaar_card = "aadhaar-card"


@dataclass(frozen=True)
class StoredImage:
    url: str
    public_id: str


class CloudinaryImageStorage:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def upload_person_image(
        self,
        person_id: UUID,
        file: UploadFile,
        kind: PersonImageKind,
    ) -> StoredImage:
        self._validate_cloudinary_config()
        self._validate_image(file, self.settings.max_person_image_upload_mb)

        cloudinary.config(
            cloud_name=self.settings.cloudinary_cloud_name,
            api_key=self.settings.cloudinary_api_key,
            api_secret=self.settings.cloudinary_api_secret,
            secure=True,
        )

        folder = f"{self.settings.cloudinary_people_folder}/{person_id}"
        public_id = f"{kind.value}"
        file.file.seek(0)
        result = cloudinary.uploader.upload(
            file.file,
            folder=folder,
            public_id=public_id,
            overwrite=True,
            resource_type="image",
        )

        secure_url = result.get("secure_url")
        stored_public_id = result.get("public_id")

        if not isinstance(secure_url, str) or not isinstance(stored_public_id, str):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Cloudinary did not return image details",
            )

        return StoredImage(url=secure_url, public_id=stored_public_id)

    def upload_meter_reading_image(
        self,
        room_id: UUID,
        file: UploadFile,
    ) -> StoredImage:
        self._validate_cloudinary_config()
        self._validate_image(file, self.settings.max_meter_reading_image_upload_mb)

        cloudinary.config(
            cloud_name=self.settings.cloudinary_cloud_name,
            api_key=self.settings.cloudinary_api_key,
            api_secret=self.settings.cloudinary_api_secret,
            secure=True,
        )

        folder = f"{self.settings.cloudinary_meter_readings_folder}/{room_id}"
        file.file.seek(0)
        result = cloudinary.uploader.upload(
            file.file,
            folder=folder,
            resource_type="image",
        )

        secure_url = result.get("secure_url")
        stored_public_id = result.get("public_id")

        if not isinstance(secure_url, str) or not isinstance(stored_public_id, str):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Cloudinary did not return image details",
            )

        return StoredImage(url=secure_url, public_id=stored_public_id)

    def _validate_cloudinary_config(self) -> None:
        missing = [
            name
            for name, value in {
                "CLOUDINARY_CLOUD_NAME": self.settings.cloudinary_cloud_name,
                "CLOUDINARY_API_KEY": self.settings.cloudinary_api_key,
                "CLOUDINARY_API_SECRET": self.settings.cloudinary_api_secret,
            }.items()
            if not value
        ]

        if missing:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Cloudinary is not configured: {', '.join(missing)}",
            )

    def _validate_image(self, file: UploadFile, max_upload_mb: int) -> None:
        if file.content_type is None or not file.content_type.startswith("image/"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only image files are allowed",
            )

        max_bytes = max_upload_mb * 1024 * 1024
        file.file.seek(0, 2)
        size = file.file.tell()
        file.file.seek(0)

        if size > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Image must be {max_upload_mb} MB or smaller",
            )
