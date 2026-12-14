Live MCP URL: https://learn-mcp-step-01.shakeebiqbals.workers.dev/mcp

# Step 01: Hello World

A stateless remote MCP server on Cloudflare Workers with two read-only tools: `greet` and `get_time`.

## Files

- `src/server.ts`: the two tools and their Zod schemas
- `src/index.ts`: serves `/mcp` with `createMcpHandler`
- `test/index.test.ts`: 20 concurrent `greet` calls, plus input and time zone checks
- `cloudflare.config.ts`: Worker name and compatibility date

## Run and test

```bash
npm ci
npm run typecheck
npm test
npm run dev      # local server; the MCP endpoint is the printed URL plus /mcp
```

Inspector, in a second terminal: `npx @modelcontextprotocol/inspector`, choose Streamable HTTP and enter the local `/mcp` URL.

## Deploy

```bash
npx cf auth login    # approve in the browser
npm run deploy
```

## What I built and why

(Write this in your own words.)

## Reflection

What I learned:
What was hard and how I got past it:
What I will learn next on my own:
