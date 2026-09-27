import asyncio

from openai import AsyncOpenAI

from backend.app.adapters.agent_providers.base import AgentInvocationError, AgentProviderClient

REQUIRED_KEYS = ("api_key", "assistant_id")
RUN_TIMEOUT_SECONDS = 60
POLL_INTERVAL_SECONDS = 1.0
TERMINAL_STATUSES = {"completed", "failed", "cancelled", "expired", "requires_action"}


class OpenAiAssistantsClient(AgentProviderClient):
    """**OpenAI Assistants API (Threads/Runs):** `endpoint_url` is not used here because OpenAI provides its own fixed base URL.

    The `headers` dictionary acts as a **configuration bag** containing:
    - `api_key`
    - `assistant_id`

    For every call, a **new thread is created**. Existing threads are not reused because the current **Conversation model does not store a `thread_id`**."""

    async def invoke(self, message: str, *, endpoint_url: str, headers: dict[str, str]) -> str:
        missing = [key for key in REQUIRED_KEYS if not headers.get(key)]
        if missing:
            raise AgentInvocationError(
                f"Missing OpenAI Assistants config: {', '.join(missing)}. "
                "Provide api_key and assistant_id."
            )

        client = AsyncOpenAI(api_key=headers["api_key"])
        try:
            thread = await client.beta.threads.create()
            await client.beta.threads.messages.create(
                thread_id=thread.id, role="user", content=message
            )
            run = await client.beta.threads.runs.create(
                thread_id=thread.id, assistant_id=headers["assistant_id"]
            )
            run = await self._wait_for_completion(client, thread.id, run.id)

            if run.status != "completed":
                raise AgentInvocationError(
                    f"Assistant run ended with status {run.status!r}"
                    + (f": {run.last_error.message}" if run.last_error else "")
                )

            return await self._read_reply(client, thread.id)
        except AgentInvocationError:
            raise
        except Exception as exc:
            raise AgentInvocationError(f"OpenAI Assistants call failed: {exc}") from exc

    @staticmethod
    async def _wait_for_completion(client: AsyncOpenAI, thread_id: str, run_id: str):
        elapsed = 0.0
        while elapsed < RUN_TIMEOUT_SECONDS:
            run = await client.beta.threads.runs.retrieve(thread_id=thread_id, run_id=run_id)
            if run.status in TERMINAL_STATUSES:
                return run
            await asyncio.sleep(POLL_INTERVAL_SECONDS)
            elapsed += POLL_INTERVAL_SECONDS
        raise AgentInvocationError(f"Assistant run timed out after {RUN_TIMEOUT_SECONDS}s.")

    @staticmethod
    async def _read_reply(client: AsyncOpenAI, thread_id: str) -> str:
        messages = await client.beta.threads.messages.list(thread_id=thread_id, order="desc", limit=1)
        if not messages.data:
            raise AgentInvocationError("Assistant produced no messages.")

        parts = [
            block.text.value
            for block in messages.data[0].content
            if block.type == "text"
        ]
        text = "\n".join(parts)
        if not text:
            raise AgentInvocationError("Assistant reply had no text content.")
        return text