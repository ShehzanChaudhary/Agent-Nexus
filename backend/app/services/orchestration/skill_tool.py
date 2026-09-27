from typing import Any, ClassVar

from backend.app.core.database import AsyncSessionLocal
from backend.app.models.tool_call_log import ToolSourceType
from backend.app.services.orchestration.tool_registry import Tool
from backend.app.services.persistence.skill_repository import skill_repository

class LoadSkillTool(Tool):
    name = "load_skill"
    description = (
        "Load the full SKILL.md instructions for a skill by its exact name. Call this "
        "before acting on a request whose trigger condition matches one of the "
        "available skills listed in the system prompt."
    )
    parameters: ClassVar[dict[str, Any]] = {
        "type": "object",
        "properties": {
            "name": {
                "type": "string",
                "description": "Exact skill name as listed in the system prompt."
            }
        },
        "required": ["name"],
    }
    source_type = ToolSourceType.SKILL
    source_name = "builtin"

    async def run(self, arguments: dict[str, Any]) -> str:
        name = arguments.get("name")
        if not isinstance(name, str) or not name.strip():
            raise ValueError("'name' must be a non-empty string, matching a skill's exact name")

        async with AsyncSessionLocal() as db:
            skill = await skill_repository.get_by_name(db, name.strip())
            if skill is None:
                raise ValueError(f"No skill named {name!r}. Check the exact name in the system prompt.")
            if not skill.is_enabled:
                raise ValueError(f"Skill {name!r} exists but is currently disabled.")

            await skill_repository.increment_run_count(db, skill.id)
            await db.commit()

            return skill.instructions

def register_skill_tool() -> None:
    """Run it during application startup, after register_builtin_tools has completed."""
    from backend.app.services.orchestration.tool_registry import tool_registry

    if tool_registry.get(LoadSkillTool.name) is None:
        tool_registry.register(LoadSkillTool())