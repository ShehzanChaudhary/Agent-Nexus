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

from backend.app.models.mcp_server import McpServer, McpTransport

CONNECT_TIMEOUT_SECONDS = 20

class McpConnectionError(Exception):
    """Server connection or handshake failed. The message is user-safe (stored in `last_error`)."""

class McpConnection:
    """A live session with an MCP server. As long as it remains open, it handles both the tool list and tool calls—MCP does not establish a new connection for every call, so the session must be kept open in the process memory (managed by McpManager)."""

    def __init__(self, server_id: UUID, session: ClientSession, stack: AsyncExitStack) -> None:
        self.server_id = server_id
        self._session = session
        self._stack = stack

    @classmethod
    async def connect(cls, server: McpServer, secrets: dict[str, str]) -> "McpConnection":
        stack = AsyncExitStack()
        try:
            read, write = await cls._open_transport(stack, server, secrets)
            session = await stack.enter_async_context(ClientSession(read, write))
            await session.initialize()
        except Exception as exc:
            await stack.aclose()
            raise McpConnectionError(f"Could not connect to {server.name!r}: {exc}") from exc
        return cls(server.id, session, stack)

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

        result = await stack.enter_async_context(streamable_http_client(server.url, headers=secrets or None))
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
        await self._stack.aclose()