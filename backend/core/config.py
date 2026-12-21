from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
        env_nested_delimiter="__",
    )

    database_url: str = (
        "postgresql+psycopg://postgres:postgres@localhost:5432/queueless"
    )

    @field_validator("database_url")
    @classmethod
    def use_psycopg3_driver(cls, v: str) -> str:
        """
        Neon and others often provide `postgresql://` or `postgres://`, which makes
        SQLAlchemy pick psycopg2. We use psycopg3 only — rewrite the scheme.
        """
        url = v.strip()
        if url.startswith("postgresql+psycopg://"):
            return url
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url.removeprefix("postgres://")
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url.removeprefix("postgresql://")
        return url
    # Browsers treat localhost vs 127.0.0.1 as different origins — include both for dev.
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    public_api_base_url: str = "http://localhost:8000"

    # Telegram bot — create one with @BotFather.
    telegram_bot_token: str = ""
    telegram_bot_username: str = ""
    # Random string; Telegram echoes it in X-Telegram-Bot-Api-Secret-Token on webhooks.
    telegram_webhook_secret: str = ""

    # Clerk session-token verification for staff routes.
    # JWKS URL looks like https://<your-instance>.clerk.accounts.dev/.well-known/jwks.json
    clerk_jwks_url: str = ""
    clerk_issuer: str = ""
    # Local dev / tests only. Never enable in production.
    auth_disabled: bool = False

    # IANA zone used for "today" in host metrics (server runs in UTC).
    app_timezone: str = "Asia/Kolkata"

    table_ready_grace_minutes: int = 10
    reminder_before_expiry_minutes: int = 2


settings = Settings()
