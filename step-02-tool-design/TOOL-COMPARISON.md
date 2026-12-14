# Tool design: bad vs good

Both versions read the same notes. The bad one is in [src/bad-tool.ts](src/bad-tool.ts) and is never
registered. The good one is `list_notes` in [src/server.ts](src/server.ts).

A model cannot see a tool's code. It chooses and calls a tool from its name, description and schemas.

| | Bad: `data` | Good: `list_notes` | Why it matters to the model |
| --- | --- | --- | --- |
| Name | `data` | `list_notes` | The good name states the action and the object. `data` could mean anything, and can be confused with tools from other servers. |
| Description | None | What it returns, when to use it, when to use `get_note` instead | This is how the model picks between similar tools. |
| Input | `q`, any type, plus any other key | `customer`, `category` (fixed list), `limit` (1 to 50), nothing else | The bad schema makes the model guess. The good one shows the valid calls. |
| Wrong input | Accepted and ignored | Rejected, naming the problem | A rejected call can be corrected. An ignored one produces a confident wrong answer. |
| Output | Raw storage keys and metadata | Summary, plus named fields described by an output schema | The model gets note IDs it can pass straight to `get_note`. |
| Annotations | None, so clients assume it may change or delete data | Read-only | Clients can use this to decide whether to ask the user first. |
| Storage errors | Internal message passed through | Plain message with a next step | The model knows whether to retry or tell the user. |

## Example requests

| User asks | Likely with `data` | With `list_notes` |
| --- | --- | --- |
| "What do we have on Karachi Foods?" | Skipped, or called with a guessed `q` and every customer's notes come back | `{ "customer": "Karachi Foods" }` |
| "Show my last 3 follow-ups" | Arguments invented, all ignored | `{ "category": "follow_up", "limit": 3 }` |
| "Open the second one" | No clear note ID to use | Takes the `id` from the list and calls `get_note` |

## Why the good version gets called correctly more often

- **Selection:** the name and description match the words people use, so the model can tell that this
  tool fits, and that `get_note` or `delete_note` does not.
- **Arguments:** types, limits and fixed values leave little to guess.
- **Recovery:** when a call is wrong, the error says what to fix.
- **Follow-up:** the result has the exact values the next tool needs.

## Limits of this comparison

This is reasoning from the tool definitions, not a measurement. To measure it, register each version on
its own local server, run the same requests several times with the same client and model, and count how
often the right tool is called with the right arguments.
