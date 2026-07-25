from functools import lru_cache

from pydantic import Field, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Rental Room Manager API"
    database_url: str = (
        "postgresql+psycopg://rental_app:change-me-local@database:5432/rental_manager"
    )
    backend_cors_origins: str = Field(default="http://localhost:3000")
    secret_key: str = "dev-only-change-me"
    access_token_expire_minutes: int = 30
    owner_email: str = "owner@example.com"
    owner_password: str = "change-me-owner-password"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @computed_field
    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.backend_cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
