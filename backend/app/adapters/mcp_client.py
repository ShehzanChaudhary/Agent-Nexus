import asyncio
import os
import sys
import shlex
from contextlib import AsyncExitStack
from typing import Any
from uuid import UUID

from mcp import ClientSession
from mcp.client.sse import sse_client
from mcp.client.stdio import StdioServerParameters, stdio_client
from mcp.client.streamable_http import streamable_http_client

from backend.app.adapters.logger import logger
from backend.app.models.mcp_server import McpServer, McpTransport

from mcp.client.streamable_http import streamable_http_client
from mcp.shared._httpx_utils import create_mcp_http_client

CONNECT_TIMEOUT_SECONDS = 20
CLOSE_TIMEOUT_SECONDS = 5


class McpConnectionError(Exception):
    """Server connection or handshake failed. The message is user-safe (stored in `last_error`)."""


class McpConnection:
    """A live session with an MCP server.

    The transport and session are owned by ONE dedicated background task. anyio requires
    that a task group is exited in the same task that entered it, but FastAPI runs every
    HTTP request in its own task, so connect and disconnect requests cannot share a context
    stack. The background task enters the contexts, waits for `stop`, and exits them itself.
    """

    def __init__(
        self,
        server_id: UUID,
        session: ClientSession,
        task: asyncio.Task,
        stop_event: asyncio.Event,
    ) -> None:
        self.server_id = server_id
        self._session = session
        self._task = task
        self._stop = stop_event

    @classmethod
    async def connect(cls, server: McpServer, secrets: dict[str, str]) -> "McpConnection":
        loop = asyncio.get_running_loop()
        ready: asyncio.Future[ClientSession] = loop.create_future()
        stop = asyncio.Event()
        task = asyncio.create_task(
            cls._run(server, secrets, ready, stop), name=f"mcp-{server.name}"
        )
        try:
            session = await ready
        except BaseException:
            # Handshake failed, or the caller timed out / was cancelled.
            # Make sure the background task (and the child process) is cleaned up.
            if not task.done():
                task.cancel()
            await asyncio.gather(task, return_exceptions=True)
            raise
        return cls(server.id, session, task, stop)

    @classmethod
    async def _run(
        cls,
        server: McpServer,
        secrets: dict[str, str],
        ready: "asyncio.Future[ClientSession]",
        stop: asyncio.Event,
    ) -> None:
        try:
            async with AsyncExitStack() as stack:
                read, write = await cls._open_transport(stack, server, secrets)
                session = await stack.enter_async_context(ClientSession(read, write))
                await session.initialize()
                if not ready.done():
                    ready.set_result(session)
                await stop.wait()
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            if not ready.done():
                ready.set_exception(
                    McpConnectionError(f"Could not connect to {server.name!r}: {exc}")
                )
            else:
                logger.warning("MCP server %s closed with error: %s", server.name, exc)

    @staticmethod
    async def _open_transport(stack: AsyncExitStack, server: McpServer, secrets: dict[str, str]) -> tuple[Any, Any]:
        if server.transport is McpTransport.STDIO:
            if not server.command:
                raise McpConnectionError("stdio server has no command configured.")
            parts = shlex.split(server.command)
            env = {**os.environ, **secrets} if secrets else None

            if sys.platform == "win32":
                # Windows par npx/npm/node jaise .cmd wrappers seedha spawn nahi hote
                # (WinError 193): cmd.exe /c ke through chalana padta hai.
                params = StdioServerParameters(command="cmd", args=["/c", *parts], env=env)
            else:
                params = StdioServerParameters(command=parts[0], args=parts[1:], env=env)

            return await stack.enter_async_context(stdio_client(params))
        if not server.url:
            raise McpConnectionError(f"{server.transport.value} server has no url configured")

        if server.transport is McpTransport.SSE:
            return await stack.enter_async_context(sse_client(server.url, headers=secrets or None))

        # Streamable HTTP: headers ab HTTP client ke through pass hote hain.
        # Client ko pehle stack mein daala hai, taaki woh transport ke baad close ho.
        http_client = await stack.enter_async_context(
            create_mcp_http_client(headers=secrets or None)
        )
        result = await stack.enter_async_context(
            streamable_http_client(server.url, http_client=http_client)
        )
        return result[0], result[1]

    async def list_tools(self) -> list[Any]:
        result = await self._session.list_tools()
        return result.tools

    async def call_tool(self, name: str, arguments: dict[str, Any]) -> str:
        result = await self._session.call_tool(name, arguments)
        text_parts = [block.text for block in result.content if getattr(block, "text", None)]
        text = "\n".join(text_parts) if text_parts else "(no output)"
        if result.is_error:
            raise ValueError(text)
        return text

    async def close(self) -> None:
        """Ask the owner task to shut the session down and wait for it to finish."""
        self._stop.set()
        try:
            await asyncio.wait_for(self._task, timeout=CLOSE_TIMEOUT_SECONDS)
        except asyncio.TimeoutError:
            # wait_for already cancelled the task; it exited in its own task context.
            logger.warning("MCP connection %s did not close in time; cancelled", self.server_id)
        except Exception:
            logger.exception("Error while closing MCP connection %s", self.server_id)