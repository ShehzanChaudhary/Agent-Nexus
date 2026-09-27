import httpx

from backend.app.adapters.agent_providers.base import AgentInvocationError, AgentProviderClient

REQUEST_TIMEOUT_SECONDS = 60.0

class CustomHTTPClient(AgentProviderClient):
    """A generic contract for self-hosted or custom agents: send a POST request to endpoint_url with:
    {"message": "<text>"}

    The response is expected to contain the agent's reply as a string in one of these fields:
    reply | response | output | message | text

    Alternatively, the response can be plain text."""

    async def invoke(self, message: str, *, endpoint_url: str, headers: dict[str, str]) -> str:
        try:
            async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
                response = await client.post(endpoint_url, json={"message": message}, headers=headers)
                response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise AgentInvocationError(f"Agent endpoint returned {exc.response.status_code}: {exc.response.text[:300]}") from exc
        except httpx.HTTPError as exc:
            raise AgentInvocationError(f"Could not reach agent endpoint: {exc}") from exc

        try:
            data = response.json()
        except ValueError:
            return response.text

        if isinstance(data, dict):
            for key in ("reply", "response", "output", "message", "text"):
                if isinstance(data.get(key), str):
                    return data[key]
            return str(data)  # If none of the known keys are found, **convert the entire dictionary to text and use that as the response**.
        return str(data)
