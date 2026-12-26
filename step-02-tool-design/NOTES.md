Live URL: https://learn-mcp-step-02.shakeebiqbals.workers.dev/mcp

# Step 02 notes

## What I built

I replaced the step 01 demo tools (`greet`, `get_time`) with a notes toolset for Stockroom's sales
reps: account notes about customers, stored in Cloudflare Workers KV.

| Tool | What it does | Annotations |
| --- | --- | --- |
| `list_notes` | Lists notes, newest first, with IDs and short previews. Filters by customer and category | `readOnlyHint` |
| `get_note` | Reads the full text of one note by ID | `readOnlyHint` |
| `create_note` | Saves a note: customer, text and category | `destructiveHint: false` |
| `delete_note` | Deletes one note by ID | `destructiveHint`, `idempotentHint` |

All four set `openWorldHint: false`. The server is deployed as its own Worker, `learn-mcp-step-02`,
with its own KV namespace, `learn-mcp-step-02-notes`, so step 01 stays live while it is graded.

I also wrote a deliberately bad version of `list_notes`, called `data`, in `src/bad-tool.ts`. Nothing
imports it, so it is type-checked but never deployed. `TOOL-COMPARISON.md` explains why the good
version gets called correctly more often.

## Design decisions

- **Notes live in KV, not in the Worker's memory.** Any copy of the Worker can answer the next call,
  and a copy can disappear at any time, so memory would lose or split notes.
- **One new server per request.** `createMcpHandler` is built once at module level, and it calls
  `createServer` for each request, so no request data is shared between users.
- **Precise input schemas (Zod 4).** Every input object is strict, so unknown keys are rejected.
  `customer` is 1 to 80 characters with no line breaks or control characters, `text` is 1 to 2,000
  characters, `category` is one of `call`, `visit`, `request`, `follow_up` or `other`, `limit` is 1 to
  50 (default 20), and a note ID must match the format the server issues.
- **Descriptions say when to use each tool**, for example `list_notes` points to `get_note` for the
  full text. The model chooses tools from names, descriptions and schemas, not from code.
- **Structured output.** Each tool has an output schema and returns a short summary for people, the
  same data as JSON text, and `structuredContent`.
- **Recoverable errors.** A missing note or a storage failure returns `isError` with a plain message
  and a next step (for example, call `list_notes` for current IDs). Internal error details stay in
  the Worker logs.
- **Newest first without sorting.** IDs start with a countdown timestamp, and KV lists keys in
  ascending order. Each key stores a small summary as metadata, so listing needs no extra reads.
- **KV is eventually consistent.** A note saved in the last minute may not appear in `list_notes`
  yet, and the tools say so instead of failing silently.

## How to run it

From `step-02-tool-design/`:

```bash
npm ci
npm run typecheck
npm test         # Vitest in the Workers runtime
npm run dev      # local server; the MCP endpoint is the printed URL plus /mcp
```

To inspect the local server, run `npx @modelcontextprotocol/inspector@latest` in a second terminal,
choose Streamable HTTP and enter the local `/mcp` URL.

To deploy (this replaces only the `learn-mcp-step-02` Worker):

```bash
npx cf auth login    # approve in the browser
npm run deploy
```

There is no sign-in yet (that comes in step 04), so anyone with the URL can read, create and delete
notes. Use made-up customer data only.

## Reflection

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
