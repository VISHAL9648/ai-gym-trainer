from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


_BACKEND_DIR = Path(__file__).resolve().parents[2]
_ROOT_DIR = _BACKEND_DIR.parent


class Settings(BaseSettings):
    APP_NAME: str = "Suvi AI API"
    ENVIRONMENT: str = "development"
    DATABASE_URL: str = f"sqlite:///{(_BACKEND_DIR / 'suvi_dev.db').as_posix()}"
    GROQ_API_KEY: str = ""
    CORS_ORIGINS: str = "http://localhost:3000"

    model_config = SettingsConfigDict(
        env_file=[str(_ROOT_DIR / ".env"), str(_BACKEND_DIR / ".env")],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()
