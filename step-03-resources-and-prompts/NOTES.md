Live URL: https://learn-mcp-step-03.shakeebiqbals.workers.dev/mcp (not deployed yet: confirm after prompt 6)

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

## Reflection

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
