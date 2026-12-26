Live URL: https://learn-mcp-step-03.shakeebiqbals.workers.dev/mcp

# Step 03 notes

## Why MCP prompts are rarely used today

- **The user has to go looking.** A prompt runs only when someone picks it from a menu or slash
  command. Saying "summarize this week's notes" in chat does not trigger it, and the model cannot
  choose it.
- **Client support and UI differ.** Where a client shows prompts, they sit in different places, and
  some clients do not show them at all.
- **They are only a starting message.** A prompt fills in a template once. It cannot bring in more
  instructions later, when the task needs them.
- **Skills took over the main job.** Reusable procedures now have a format the model can load by
  itself. The bootcamp's step 03 guide notes that MCP's maintainers consider prompts mostly out of use.

Prompts are still part of the spec and still useful when the user should decide exactly when something
runs.

## How a skill served over MCP (step 10) differs

| | Prompt (`summarize_notes`) | Skill over MCP |
| --- | --- | --- |
| Who picks it | The user | The model, from its name and description, or the user |
| When it loads | When the user picks it (`prompts/get`) | Name and description up front; `SKILL.md` and other files only when needed, after any approval |
| What it carries | Messages with a string argument | Instructions plus supporting files |
| Trust | The user chose to run it | The client verifies the files and may ask the user to approve them |
| Protocol | Core MCP | Extension `io.modelcontextprotocol/skills`, in beta |

## Do skills work better across clients? Not yet

The design is more portable: a skill follows the shared Agent Skills format, and the model can use it
without the client needing a prompt menu. Support is still catching up, though. As of 14 December 2026,
Claude and Claude Code support skills over MCP in public beta, ChatGPT only partly, and many clients
not at all. So the tools and their descriptions must work on their own, with prompts and skills as
extras. Check the [client support matrix](https://modelcontextprotocol.io/extensions/client-matrix)
before relying on either.

Sources: [Prompts spec](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts),
[Skills extension](https://modelcontextprotocol.io/extensions/skills/overview),
[Claude announcement](https://claude.com/resources/articles/skills-over-mcp-tasks-and-more).

## Client verification

All checks below ran against the live server,
`https://learn-mcp-step-03.shakeebiqbals.workers.dev/mcp`.

### Claude (connector `Shakeeb-03-MCP`)

- `list_notes`: passed.
- Resource discovery: passed. Claude listed `note://note_8202746668598-f0f3496f`.
- Resource reading: passed. Claude returned the full note: customer, category, saved time and text.
- Prompt discovery and invocation: not available in the tested Claude chat. Claude could list and read
  resources, but had no way to list or run MCP prompts, so `summarize_notes` could not be discovered
  or invoked there. Claude did not simulate a result.
- All Claude checks were read-only. No notes were created, edited or deleted.

This is a difference in client support, not a server defect: the same prompt works through the MCP
Inspector (below).

### MCP Inspector

- `prompts/list` returned `summarize_notes` with its optional `tag` argument.
- `prompts/get` with `tag=call` returned the prompt's instructions.

### ChatGPT

**Screenshot testing in ChatGPT was intentionally skipped. ChatGPT was not tested for this step.**

As the step 03 submission checklist allows, the MCP Inspector results above are the alternative
evidence for the prompt. The notes tools remain the way to reach the same data in any client that
supports MCP tools.

## Tool, resource or prompt?

The test: who should decide to use it? The model (tool), the person or app (resource), or the person
starting a task (prompt).

| Feature | Primitive | Why | Move? |
| --- | --- | --- | --- |
| `list_notes` | Tool | The model chooses the filters while answering a question. Listed resources cannot be filtered by the model. | Keep |
| `get_note` | Tool | Reads the same data as `note://{id}`, but the model can call it itself. It may not be able to open a resource. | Keep, although it duplicates the resource on purpose |
| `create_note` | Tool | It changes data. | Keep |
| `delete_note` | Tool | It changes data and cannot be undone, so clients should be able to ask first. | Keep |
| `note://{id}` and `resources/list` | Resource | Read-only data a person can choose to attach. | Keep |
| List-changed notification | Neither | A protocol message that says the resource list is out of date. | Not applicable |
| `summarize_notes` | Prompt | A task a person starts on purpose. | Make it a skill in step 10 |

## Suggestions

Nothing has to move now. Three gaps are worth closing, none of them built yet:

1. **Add a `since` date to `list_notes`.** The prompt asks for the last 7 days, but the tool cannot
   filter by date, so the model filters by hand and sees at most 50 notes. This is a new argument,
   not a new tool.
2. **Add an account resource, such as `account://{customer}/notes`.** Reps want to attach an
   account's notes, and today they attach them one at a time. It needs a consistent customer name or
   ID first, because names are free text.
3. **Move `summarize_notes` to a skill in step 10.** The model could then start the review when
   someone asks for it in ordinary words. Keep the prompt until the clients you support load skills.

Also check in step 04: there is no sign-in yet, so anyone with the URL can read, create and delete
notes, through tools and resources alike.

## How to run it

From `step-03-resources-and-prompts/`:

```bash
npm ci
npm run typecheck
npm test         # Vitest in the Workers runtime
npm run dev      # local server; the MCP endpoint is the printed URL plus /mcp
```

To deploy (this replaces only the `learn-mcp-step-03` Worker, which uses its own KV namespace,
`learn-mcp-step-03-notes`):

```bash
npx cf auth login    # approve in the browser
npm run deploy
```

To check resources and prompts without a chat client, use the MCP Inspector CLI against the live URL
(or a local `/mcp` URL):

```bash
npx @modelcontextprotocol/inspector@latest --cli <url> --transport http --method resources/templates/list
npx @modelcontextprotocol/inspector@latest --cli <url> --transport http --method resources/list
npx @modelcontextprotocol/inspector@latest --cli <url> --transport http --method resources/read --uri "note://<id>"
npx @modelcontextprotocol/inspector@latest --cli <url> --transport http --method prompts/list
npx @modelcontextprotocol/inspector@latest --cli <url> --transport http --method prompts/get --prompt-name summarize_notes --prompt-args tag=call
```

`resources/list` shows only notes that exist, and a new note can take about a minute to appear
because Workers KV is eventually consistent. Run `npx @modelcontextprotocol/inspector@latest` without
`--cli` for the web interface, with its Resources and Prompts tabs.

## Reflection

- What I learned: I learned how MCP resources and resource templates expose stored data through URIs, and how MCP prompts provide reusable instructions. I also learned that tools, resources, and prompts have different purposes and that client support can vary.
- What was hard and how I got past it: The difficult part was verifying resources and prompts across different MCP clients. Claude could discover and read resources, but its interface did not expose prompt listing or invocation. I used MCP Inspector to independently verify `prompts/list` and `prompts/get` against the live server and documented the client limitation.
- What I will learn next on my own: I will explore MCP authentication and authorization, understand how clients securely connect to MCP servers, and learn how to protect tools and resources from unauthorized access.
