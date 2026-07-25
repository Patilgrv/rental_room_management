from functools import lru_cache
from pathlib import Path

from pydantic import Field, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    app_name: str = "Rental Room Manager API"
    database_url: str = (
        "postgresql+psycopg://rental_app:Sipl123@localhost:5432/rental_manager"
    )
    backend_cors_origins: str = Field(default="http://localhost:3000")
    secret_key: str = "dev-only-change-me"
    access_token_expire_minutes: int = 30
    owner_email: str = "owner@example.com"
    owner_password: str = "Sipl123"
    cloudinary_cloud_name: str | None = None
    cloudinary_api_key: str | None = None
    cloudinary_api_secret: str | None = None
    cloudinary_people_folder: str = "rental-room-manager/people"
    cloudinary_meter_readings_folder: str = "rental-room-manager/meter-readings"
    max_person_image_upload_mb: int = 5
    max_meter_reading_image_upload_mb: int = 5
    tesseract_cmd: str | None = None

    model_config = SettingsConfigDict(env_file=PROJECT_ROOT / ".env", extra="ignore")

    @computed_field
    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.backend_cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
