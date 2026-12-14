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

## Reflection

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
