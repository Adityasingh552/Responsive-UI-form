"""
Application configuration using pydantic-settings.

All settings are loaded from environment variables (or a .env file).
Copy .env.example → .env and fill in the values for your environment.
"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Central configuration sourced from environment variables."""

    # ── Database ──────────────────────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/udyam_db"
    TEST_DATABASE_URL: str = "sqlite+aiosqlite:///./test.db"

    # ── CORS ──────────────────────────────────────────────────────────
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    # ── OTP ───────────────────────────────────────────────────────────
    OTP_EXPIRY_SECONDS: int = 300  # 5 minutes
    OTP_RATE_LIMIT: str = "5/minute"

    # ── Dev mode ──────────────────────────────────────────────────────
    DEV_MODE: bool = True  # When True, plaintext OTP is returned in responses

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
