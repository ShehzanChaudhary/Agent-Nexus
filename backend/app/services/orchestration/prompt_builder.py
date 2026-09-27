from collections.abc import Sequence
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from jinja2 import Environment, FileSystemLoader, StrictUndefined
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.services.persistence.skill_repository import skill_repository
from backend.app.models.conversation import Message

# .../backend/app/services/orchestration/prompt_builder.py -> parents[2] == .../backend/app
PROMPTS_DIR = Path(__file__).resolve().parents[2] / "prompts"

class PromptBuilder:
    """Builds the **messages list that is sent to the LLM on every turn**."""

    def __init__(self) -> None:
        self._env = Environment(
            loader=FileSystemLoader(PROMPTS_DIR),
            undefined=StrictUndefined,
            autoescape=False,
            trim_blocks=True,
            lstrip_blocks=True,
        )

    async def build_system_prompt(self, db: AsyncSession) -> str:
        skills = await skill_repository.list_enabled_for_prompt(db)
        template = self._env.get_template("system.jinja2")
        now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")
        return template.render(now=now, skills=skills)

    async def build_messages(self, db: AsyncSession, history: Sequence[Message]) -> list[dict[str, Any]]:
        """`[system, *history]` — the **history is included in its original order**, as returned by `list_for_llm`."""
        system_prompt = await self.build_system_prompt(db)
        return [
            {"role": "system", "content": system_prompt},
            *(message.to_llm_message() for message in history),
        ]

prompt_builder = PromptBuilder()