import { createMcpHandler } from "agents/mcp/server";

import { createServer } from "./server.ts";

// Built once per isolate. It holds no request data; createServer runs per request.
const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request, env, ctx) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
