from pathlib import Path

from pydantic import PositiveInt
from pydantic_settings import BaseSettings

API_DIR = Path(__file__).resolve().parent
DB_PATH = API_DIR / "proposalforge.db"
UPLOADS_DIR = API_DIR / "uploads"
PROMPTS_DIR = API_DIR / "prompts"

OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
MODEL_MAIN = "openai/gpt-4.1"
MODEL_FAST = "openai/gpt-4.1"


class Settings(BaseSettings):
    OPENROUTER_API_KEY: str = ""
    BRAVE_SEARCH_API_KEY: str = ""
    PROSPECT_QUERY: str = '("request for proposals" OR "seeking a partner") ("workforce management" OR "payroll integration" OR "workflow automation")'
    MINIMUM_PROJECT_USD: PositiveInt | None = None
    MINIMUM_PROJECT_WEEKS: PositiveInt | None = None
    DEMO_MODE: bool = False
    DATABASE_URL: str = f"sqlite+aiosqlite:///{DB_PATH}"

    model_config = {"env_file": ".env"}


settings = Settings()
