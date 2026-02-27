from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    OPENROUTER_API_KEY: str = ""
    DEMO_MODE: bool = False
    DATABASE_URL: str = "sqlite+aiosqlite:///./dealroom.db"

    model_config = {"env_file": ".env"}


settings = Settings()
