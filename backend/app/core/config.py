from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )

    """App"""
    app_name: str = "AgentHub"
    debug: bool = False
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:5173"]

    """Database"""
    database_url: str

    """LLM"""
    openrouter_api_key: str
    openrouter_model: str
    openrouter_base_url: str = "https://openrouter.ai/api/v1"

    """Security"""
    encryption_key: str

@lru_cache
def get_settings() -> Settings:
    return Settings()