import uuid

from aiobotocore.session import get_session

from backend.app.adapters.agent_providers.base import AgentInvocationError, AgentProviderClient

REQUIRED_KEYS = ("aws_access_key_id", "aws_secret_access_key", "region", "agent_id", "agent_alias_id")

class AwsBedrockClient(AgentProviderClient):
    """AWS Bedrock Agent Runtime (InvokeAgent) does not use endpoint_url here. The Bedrock endpoint is resolved based on the AWS region.
    The headers dictionary contains the credentials and agent identifiers: aws_access_key_id, aws_secret_access_key, optional aws_session_token, region, agent_id, and agent_alias_id.
    """
    async def invoke(self, message: str, *, endpoint_url: str, headers: dict[str, str]) -> str:
        missing = [key for key in REQUIRED_KEYS if not headers.get(key)]
        if missing:
            raise AgentInvocationError(f"Missing Bedrock config: {', '.join(missing)}. "
                "Provide aws_access_key_id, aws_secret_access_key, region, agent_id, agent_alias_id.")

        session = get_session()
        try:
            async with session.create_client(
                "bedrock-agent-runtime",
                region_name=headers["region"],
                aws_access_key_id=headers["aws_access_key_id"],
                aws_secret_access_key=headers["aws_secret_access_key"],
                aws_session_token=headers.get("aws_session_token"),
            ) as client:
                response = await client.invoke_agent(
                    agentId=headers["agent_id"],
                    agentAliasId=headers["agent_alias_id"],
                    sessionId=uuid.uuid4().hex,
                    inputText=message,
                )
                return await self._read_completion(response)
        except AgentInvocationError:
            raise
        except Exception as exc:
            raise AgentInvocationError(f"Bedrock agent call failed: {exc}") from exc

    @staticmethod
    async def _read_completion(response: dict) -> str:
        """`completion` is an **EventStream**, meaning the response arrives in chunks, similar to streaming.

        We combine all the chunks here into a **single complete string** because the current **agent-as-tool contract** expects one complete string as the return value, rather than live SSE streaming."""
        parts: list[str] = []
        async for event in response["completion"]:
            chunk = event.get("chunk")
            if chunk and "bytes" in chunk:
                parts.append(chunk["bytes"].decode("utf-8"))
        text = "".join(parts)
        if not text:
            raise AgentInvocationError("Bedrock agent returned an empty response.")
        return text