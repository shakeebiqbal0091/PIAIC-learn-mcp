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

### Step 03 client verification

- MCP Inspector successfully discovered the `summarize_notes` prompt through `prompts/list`.
- MCP Inspector successfully generated its instructions through `prompts/get`.
- Claude's `Shakeeb-03-MCP` connector exposed the four tools but did not expose prompt listing or
  retrieval in the tested chat.
- Claude explicitly confirmed it did not execute or simulate the prompt.
- Prompt support in the Claude interface has not been verified yet. MCP prompts are meant to be
  chosen by the user, so the model not fetching one does not show that Claude lacks prompt support.
  I still need to check the **+** menu (**Add from Shakeeb-03-MCP**) for the note resources and the
  `summarize_notes` prompt. Nothing here points to a server defect.

## ChatGPT: resources and prompts

**Status: pending. I have not tested this in ChatGPT yet.**

The server is added to ChatGPT as a custom MCP server from **Plugins**. To check:

1. Open a new chat with the Step 03 plugin turned on.
2. Look for a way to attach a note (`note://{id}`) or to choose the `summarize_notes` prompt.
3. Ask for this week's account notes and see which tools ChatGPT calls.

ChatGPT observation: _pending_

If ChatGPT offers neither resources nor prompts, the evidence for them comes from the MCP Inspector,
which the submission checklist allows, and the notes tools remain the way to reach the same data.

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

- What I learned: MCP resources and resource templates expose stored data through URIs; prompts provide reusable task instructions; prompt generation and workflow execution are different.
- Claude could not invoke the prompt directly in the tested chat.
- The user-facing **+** menu was not verified, so Claude's ability to select the prompt through that interface remains untested. This is not evidence of a server defect.


### Claude connector verification

- `list_notes`: Passed through the live Claude connector.
- Resource discovery: Passed. Claude discovered `note://note_8202746668598-f0f3496f`.
- Resource reading: Passed. Claude returned the complete resource contents.
- Prompt discovery: Not available in the current Claude connector interface.
- Prompt invocation: Not available in the current Claude connector interface.
- Prompt functionality was independently verified against the production endpoint using MCP Inspector (`prompts/list` and `prompts/get` with `tag=call`).
- All Claude checks were read-only. No notes were created, edited, or deleted.
