Live MCP URL: https://learn-mcp-step-01.shakeebiqbals.workers.dev/mcp

# Step 01: Hello World

A stateless remote MCP server on Cloudflare Workers with two read-only tools: `greet` and `get_time`.

## Files

- `src/server.ts`: the two tools and their Zod schemas
- `src/index.ts`: serves `/mcp` with `createMcpHandler`
- `test/index.test.ts`: 20 concurrent `greet` calls, plus input and time zone checks
- `cloudflare.config.ts`: Worker name and compatibility date
- `claude.png`: evidence of successful tool execution in Claude
- `chatgpt.png`: evidence of successful tool execution in ChatGPT

## Run and test

```bash
npm ci
npm run typecheck
npm test
npm run dev      # local server; the MCP endpoint is the printed URL plus /mcp
```

Inspector, in a second terminal:

```bash
npx @modelcontextprotocol/inspector
```

Choose Streamable HTTP and enter the local `/mcp` URL.

## Deploy

```bash
npx cf auth login    # approve in the browser
npm run deploy
```

## What I built and why

I built a stateless remote MCP server using TypeScript and deployed it to Cloudflare Workers.

The server exposes two read-only tools:

- `greet`: accepts a name and returns a personalized greeting.
- `get_time`: accepts a timezone and returns the corresponding local date and time.

I built this project to understand how MCP servers expose tools to AI applications and how different MCP clients can discover and execute those tools.

I also wanted to learn how to deploy an MCP server remotely so it could be accessed by multiple AI clients through a single endpoint.

## Reflection

**What I learned:**

I learned how to create an MCP server, define tools with input schemas using Zod, and expose the tools through a Streamable HTTP endpoint.

I also learned how to deploy a remote MCP server to Cloudflare Workers and connect it to different MCP clients.

I successfully tested both tools using MCP Inspector, Claude, and ChatGPT. This helped me understand how an AI application can call tools provided by an external MCP server.

**What was hard and how I got past it:**

One challenge was understanding the connection between an MCP server and its clients. I learned that creating and deploying a server is only one part of the process; the client must also connect to the correct MCP endpoint and successfully invoke the available tools.

I worked through this by testing the server in MCP Inspector first, then connecting it to Claude and ChatGPT. I verified that both tools actually executed and returned the expected results.

**What I will learn next on my own:**

I want to learn how to build more advanced MCP servers with additional tools, resources, and prompts.

I also want to understand authentication, error handling, and how MCP servers can connect AI agents to external APIs, databases, and business workflows.

- What I learned: How to build, deploy, and connect a remote MCP server to AI clients.
- What was hard: Understanding client-server connections; I overcame this by testing with MCP Inspector before testing Claude and ChatGPT.
- What I will learn next: Advanced MCP tools, resources, prompts, authentication, and API integrations.