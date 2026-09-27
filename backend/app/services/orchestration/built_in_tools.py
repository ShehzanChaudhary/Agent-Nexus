import json
from datetime import datetime, timezone
from typing import Any, ClassVar
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from backend.app.models.tool_call_log import ToolSourceType
from backend.app.services.orchestration.tool_registry import Tool, tool_registry


class GetCurrentTimeTool(Tool):
    name = "get_current_time"
    description = (
        "Get the current date and time in a given timezone. Use this when the user asks "
        "what time or date it is, or asks for the time in a specific city or region."
    )
    parameters: ClassVar[dict[str, Any]] = {
        "type": "object",
        "properties": {
            "timezone": {
                "type": "string",
                "description": "IANA timezone name, e.g. 'Asia/Kolkata' or 'America/New_York'. Defaults to UTC.",
            }
        },
        "required": [],
    }
    source_type = ToolSourceType.BUILTIN
    source_name = "builtin"

    async def run(self, arguments: dict[str, Any]) -> str:
        timezone_name = arguments.get("timezone") or "UTC"
        if not isinstance(timezone_name, str):
            raise ValueError("'timezone' must be a string like 'Asia/Kolkata'.")

        if timezone_name.upper() == "UTC":
            tz = timezone.utc  # ZoneInfo ke bina bhi chalta hai (Windows par tzdata na ho tab bhi)
        else:
            try:
                tz = ZoneInfo(timezone_name)
            except (ZoneInfoNotFoundError, ValueError):
                raise ValueError(
                    f"Unknown timezone {timezone_name!r}. Use an IANA name like 'Asia/Kolkata'."
                ) from None

        now = datetime.now(tz)
        return json.dumps(
            {
                "timezone": timezone_name,
                "iso": now.isoformat(timespec="seconds"),
                "date": now.strftime("%Y-%m-%d"),
                "time": now.strftime("%H:%M:%S"),
                "weekday": now.strftime("%A"),
            }
        )


def register_builtin_tools() -> None:
    """App startup par ek baar chalao. Dobara chalane par bhi safe (duplicate nahi banata)."""
    for tool in (GetCurrentTimeTool(),):
        if tool_registry.get(tool.name) is None:
            tool_registry.register(tool)