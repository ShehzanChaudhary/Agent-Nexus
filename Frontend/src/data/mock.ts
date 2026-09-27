import type { Agent, Skill, ToolServer } from '../types'

export const initialSkills: Skill[] = [
  {
    id: 'skill-web-search',
    slug: 'web-search',
    name: 'Web Search',
    category: 'research',
    trigger: 'When the user asks about current events or unfamiliar topics.',
    enabled: true,
    usageCount: 412,
    createdAt: '2026-06-02T10:00:00Z',
    updatedAt: '2026-08-20T09:30:00Z',
    content: `## Instructions

You have access to a web search tool. Use it whenever the user asks about
something time-sensitive, niche, or outside your training data.

1. Formulate a focused query — prefer 3-6 keywords over a full sentence.
2. Issue the search and skim the top results before picking sources.
3. Prefer primary sources (official docs, original reporting) over
   aggregators or SEO content farms.
4. Synthesize a concise answer in your own words. Do not just paste
   snippets.
5. Cite every claim with a link in parentheses immediately after it.

## When NOT to use this skill

- The question is answerable from general knowledge with high confidence.
- The user explicitly asks you not to search.

## Output format

\`\`\`
<2-4 sentence summary>

Sources:
- [Title](url)
- [Title](url)
\`\`\`
`,
  },
  {
    id: 'skill-code-review',
    slug: 'code-review',
    name: 'Code Review',
    category: 'coding',
    trigger: 'When the user shares a diff or asks for a review.',
    enabled: true,
    usageCount: 268,
    createdAt: '2026-06-04T14:20:00Z',
    updatedAt: '2026-09-01T12:00:00Z',
    content: `## Instructions

Review the supplied diff in three passes:

1. **Correctness** — logic errors, off-by-one bugs, unhandled edge cases,
   race conditions.
2. **Security** — injection, unsafe deserialization, secrets in code,
   missing auth checks. Flag anything in the OWASP Top 10.
3. **Style & maintainability** — naming, dead code, missing tests for new
   branches. Keep this pass lightweight; don't nitpick formatting a
   linter would catch.

## Severity levels

| Level | Meaning |
| --- | --- |
| Blocking | Must fix before merge |
| Suggestion | Worth doing, not required |
| Nit | Optional polish |

## Output format

List findings grouped by severity, each with a one-line summary, the
file/line, and a concrete fix. End with a short overall verdict:
approve, approve with comments, or request changes.
`,
  },
  {
    id: 'skill-sql-analyst',
    slug: 'sql-analyst',
    name: 'SQL Analyst',
    category: 'data',
    trigger: 'When the request involves querying or analyzing tabular data.',
    enabled: true,
    usageCount: 153,
    createdAt: '2026-06-10T09:15:00Z',
    updatedAt: '2026-07-28T15:10:00Z',
    content: `## Instructions

1. Inspect the schema (via \`list_tables\` / \`describe_table\`) before
   writing a query — never guess column names.
2. Write read-only queries only. Never issue \`INSERT\`, \`UPDATE\`,
   \`DELETE\`, or DDL statements against a connected database.
3. Add a \`LIMIT\` to exploratory queries unless the user asks for a full
   export.
4. Explain the query in plain language alongside the SQL so the user can
   verify intent before it runs.

## Guardrails

- If a query would scan more than a few million rows, warn the user and
  suggest an index or narrower filter first.
- If the requested metric is ambiguous (e.g. "active user"), ask a
  clarifying question rather than assuming a definition.
`,
  },
  {
    id: 'skill-email-draft',
    slug: 'email-drafting',
    name: 'Email Drafting',
    category: 'communication',
    trigger: 'When the user needs to write or reply to an email.',
    enabled: false,
    usageCount: 74,
    createdAt: '2026-07-01T08:00:00Z',
    updatedAt: '2026-07-01T08:00:00Z',
    content: `## Instructions

Draft emails that are short, direct, and easy to skim.

1. Open with the ask or answer, not a preamble.
2. Use short paragraphs (2-3 sentences) or bullet points for lists.
3. Match the tone of the thread you're replying to — formal stays
   formal, casual stays casual.
4. Never send the email yourself — always return the draft for the user
   to review and send.

## Signature

Do not append a signature block unless the user has provided one.
`,
  },
  {
    id: 'skill-doc-writer',
    slug: 'doc-writer',
    name: 'Doc Writer',
    category: 'coding',
    trigger: 'When the user asks for README or API documentation.',
    enabled: true,
    usageCount: 91,
    createdAt: '2026-07-14T11:30:00Z',
    updatedAt: '2026-08-05T10:00:00Z',
    content: `## Instructions

1. Read the relevant source files fully before writing anything —
   don't infer behavior from filenames alone.
2. Structure output as: Overview, Installation/Setup, Usage, API
   Reference, then Troubleshooting (only if relevant).
3. Every public function/endpoint gets a signature, a one-line
   description, parameters, and a return value.
4. Include at least one runnable example per major feature.

## Style

Write in second person ("you"), present tense, active voice. Avoid
marketing language — this is reference material, not a pitch.
`,
  },
  {
    id: 'skill-data-viz',
    slug: 'data-visualization',
    name: 'Data Visualization',
    category: 'data',
    trigger: 'When the user wants to visualize a dataset or metric.',
    enabled: true,
    usageCount: 58,
    createdAt: '2026-08-02T16:45:00Z',
    updatedAt: '2026-08-02T16:45:00Z',
    content: `## Instructions

1. Pick the chart form from the shape of the data, not habit:
   - Trend over time → line chart
   - Comparison across categories → bar chart
   - Part-to-whole → stacked bar (avoid pie charts beyond 3-4 slices)
2. Never use 3D effects, dual y-axes without a strong reason, or more
   than ~8 series on one chart.
3. Always label axes with units and include a legend when there is more
   than one series.
4. State the one-sentence takeaway above or alongside the chart — don't
   make the user derive it.
`,
  },
]

export const initialTools: ToolServer[] = [
  {
    id: 'tool-github',
    name: 'GitHub',
    description: 'Repository, issue, and pull request operations.',
    transport: 'stdio',
    endpoint: 'npx -y @modelcontextprotocol/server-github',
    status: 'connected',
    tools: [
      { name: 'create_pull_request', description: 'Open a new pull request.' },
      { name: 'list_issues', description: 'List issues in a repository.' },
      { name: 'get_file_contents', description: 'Read a file from a repo.' },
    ],
    addedAt: '2026-05-20T09:00:00Z',
  },
  {
    id: 'tool-postgres',
    name: 'Postgres',
    description: 'Read-only access to the analytics database.',
    transport: 'stdio',
    endpoint: 'npx -y @modelcontextprotocol/server-postgres',
    status: 'connected',
    tools: [
      { name: 'query', description: 'Run a read-only SQL query.' },
      { name: 'list_tables', description: 'List tables in the schema.' },
    ],
    addedAt: '2026-05-22T12:00:00Z',
  },
  {
    id: 'tool-slack',
    name: 'Slack',
    description: 'Send messages and read channel history.',
    transport: 'sse',
    endpoint: 'https://mcp.internal/slack/sse',
    status: 'error',
    tools: [
      { name: 'post_message', description: 'Post a message to a channel.' },
      { name: 'search_messages', description: 'Search Slack message history.' },
    ],
    addedAt: '2026-06-11T15:30:00Z',
  },
  {
    id: 'tool-filesystem',
    name: 'Filesystem',
    description: 'Sandboxed read/write access to the workspace directory.',
    transport: 'stdio',
    endpoint: 'npx -y @modelcontextprotocol/server-filesystem /workspace',
    status: 'connected',
    tools: [
      { name: 'read_file', description: 'Read a file from disk.' },
      { name: 'write_file', description: 'Write a file to disk.' },
      { name: 'list_directory', description: 'List directory contents.' },
    ],
    addedAt: '2026-06-15T08:00:00Z',
  },
  {
    id: 'tool-http',
    name: 'HTTP Fetch',
    description: 'General-purpose outbound HTTP requests.',
    transport: 'http',
    endpoint: 'https://mcp.internal/http/fetch',
    status: 'disconnected',
    tools: [{ name: 'fetch', description: 'Fetch a URL and return its contents.' }],
    addedAt: '2026-07-03T13:20:00Z',
  },
]

export const initialAgents: Agent[] = [
  {
    id: 'agent-support-foundry',
    name: 'Support Assistant',
    description: 'Azure AI Foundry agent that triages and answers support tickets.',
    provider: 'azure-ai-foundry',
    endpoint: 'https://neurawave-ai.services.ai.azure.com/api/projects/support/agents/asst_7hq2k',
    headers: [{ id: 'h1', key: 'api-key', value: 'ak-foundry-9f2c1b7a4e6d0c3f' }],
    status: 'connected',
    isDefault: true,
    createdAt: '2026-05-18T09:00:00Z',
  },
  {
    id: 'agent-research-bedrock',
    name: 'Research Agent',
    description: 'AWS Bedrock agent that researches open questions with cited sources.',
    provider: 'aws-bedrock',
    endpoint: 'https://bedrock-agent-runtime.us-east-1.amazonaws.com/agents/AGENT7K2/agentAliases/PROD/sessions',
    headers: [{ id: 'h1', key: 'Authorization', value: 'Bearer AKIAV3X7QZ2N9M4B6C8D' }],
    status: 'connected',
    isDefault: false,
    createdAt: '2026-06-01T09:00:00Z',
  },
  {
    id: 'agent-data-custom',
    name: 'Data Analyst',
    description: 'Self-hosted LangGraph agent for SQL analysis and charting.',
    provider: 'custom',
    endpoint: 'https://agents.internal.neurawave.dev/data-analyst/invoke',
    headers: [
      { id: 'h1', key: 'Authorization', value: 'Bearer nw_live_sk_4d8e1a2f9c' },
      { id: 'h2', key: 'X-Team', value: 'data-platform' },
    ],
    status: 'error',
    isDefault: false,
    createdAt: '2026-06-12T09:00:00Z',
  },
  {
    id: 'agent-support-openai',
    name: 'Support Bot',
    description: 'OpenAI Assistants API agent for drafting customer email replies.',
    provider: 'openai',
    endpoint: 'https://api.openai.com/v1/threads/runs',
    headers: [
      { id: 'h1', key: 'Authorization', value: 'Bearer sk-proj-2b9f6a1d8e0c4b7a' },
      { id: 'h2', key: 'OpenAI-Beta', value: 'assistants=v2' },
    ],
    status: 'disconnected',
    isDefault: false,
    createdAt: '2026-07-05T09:00:00Z',
  },
]
