import os
from pathlib import Path

from pydantic_settings import BaseSettings

API_DIR = Path(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = API_DIR / "proposalforge.db"
UPLOADS_DIR = API_DIR / "uploads"
PROMPTS_DIR = API_DIR / "prompts"

OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
MODEL_MAIN = "anthropic/claude-sonnet-4"
MODEL_FAST = "openai/gpt-4.1-mini"


class Settings(BaseSettings):
    OPENROUTER_API_KEY: str = ""
    DEMO_MODE: bool = False
    DATABASE_URL: str = f"sqlite+aiosqlite:///{DB_PATH}"

    model_config = {"env_file": ".env"}


settings = Settings()
