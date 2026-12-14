import { createMcpHandler } from "agents/mcp/server";

import { createServer } from "./server.ts";

// Built once per isolate. It holds no request data; createServer runs per request.
// The server gets a callback, so a create or delete can tell this handler's open
// subscriptions/listen streams that the resource list changed.
const handler = createMcpHandler(() => createServer(() => handler.notify.resourcesChanged()), {
	route: "/mcp",
});

export default {
	fetch(request, env, ctx) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
