import httpx

from backend.app.adapters.agent_providers.base import AgentInvocationError, AgentProviderClient

REQUEST_TIMEOUT_SECONDS = 60.0

class AzureFoundryClient(AgentProviderClient):
    """For the stable Chat Completions contract used by Azure AI Foundry / Azure OpenAI:
    - Send a POST request to endpoint_url.
    - Request body:
    {
        "messages": [
            {
                "role": "user",
                "content": "<message>"
            }
        ]
    }

    - Read the response from:
    choices[0].message.content

    The endpoint_url already includes the deployment name and the api-version query parameter. The user provides the complete URL through the UI."""

    async def invoke(self, message: str, *, endpoint_url: str, headers: dict[str, str]) -> str:
        body = {"messages": [{"role": "user", "content": message}]}

        try:
            async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
                response = await client.post(endpoint_url, json=body, headers=headers)
                response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise AgentInvocationError(
                f"Azure agent returned {exc.response.status_code}: {exc.response.text[:300]}"
            ) from exc
        except httpx.HTTPError as exc:
            raise AgentInvocationError(f"Could not reach Azure agent endpoint: {exc}") from exc

        try:
            data = response.json()
            return data["choices"][0]["message"]["content"]
        except (ValueError, KeyError, IndexError, TypeError) as exc:
            raise AgentInvocationError(
                f"Unexpected response shape from Azure agent: {response.text[:300]}"
            ) from exc