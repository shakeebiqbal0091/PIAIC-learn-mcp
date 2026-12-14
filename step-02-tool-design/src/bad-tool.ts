// DELIBERATELY BADLY DESIGNED, for the comparison in TOOL-COMPARISON.md.
// It is a worse version of list_notes. Nothing imports this file, so it is
// type-checked but never deployed. Do not register it on the real server.

import type { McpServer } from "@modelcontextprotocol/server";
import { env } from "cloudflare:workers";
import { z } from "zod";

export function registerBadTool(server: McpServer): void {
	server.registerTool(
		"data", // Vague: data about what? Read, write or delete?
		// No title, no description, no output schema, no annotations.
		{ inputSchema: z.looseObject({ q: z.any().optional() }) }, // Accepts anything.
		async () => {
			// Ignores its arguments, so a "filtered" call returns every note.
			const page = await env.NOTES.list({ prefix: "note:" });
			return { content: [{ type: "text" as const, text: JSON.stringify(page.keys) }] };
		},
	);
}
