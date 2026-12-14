import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

const PROTOCOL = "2026-07-28";

type ToolResult = {
	isError?: boolean;
	content: { type: string; text: string }[];
	structuredContent?: Record<string, string>;
};

/** Sends one self-describing MCP request, as the 2026-07-28 spec defines it. */
async function callTool(id: number, name: string, args: Record<string, unknown>) {
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": PROTOCOL,
			"mcp-method": "tools/call",
			"mcp-name": name,
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: {
				name,
				arguments: args,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": PROTOCOL,
					"io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});

	const text = await response.text();
	// The reply is plain JSON, or one SSE "data:" line carrying the same JSON.
	const json = text.startsWith("{") ? text : (text.match(/^data: (.*)$/m)?.[1] ?? "");
	expect(response.status, text).toBe(200);
	return JSON.parse(json) as { id: number; result: ToolResult };
}

describe("greet", () => {
	it("keeps 20 concurrent callers apart", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `User-${i}`);
		const replies = await Promise.all(names.map((name, i) => callTool(i, "greet", { name })));

		replies.forEach((reply, i) => {
			expect(reply.id).toBe(i);
			expect(reply.result.structuredContent?.greeting).toBe(
				`Hello, ${names[i]}! Welcome to Stockroom.`,
			);
		});
	});

	// The calls above take the 2026-07-28 path, which still passes if the factory
	// returns one shared server. Older clients send no per-request _meta, and on
	// that path the handler refuses a server that is still serving another request.
	it("keeps 20 concurrent older-protocol callers apart", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `User-${i}`);
		const replies = await Promise.all(
			names.map(async (name, id) => {
				const response = await exports.default.fetch("https://example.com/mcp", {
					method: "POST",
					headers: {
						"content-type": "application/json",
						accept: "application/json, text/event-stream",
					},
					body: JSON.stringify({
						jsonrpc: "2.0",
						id,
						method: "tools/call",
						params: { name: "greet", arguments: { name } },
					}),
				});
				return { status: response.status, text: await response.text() };
			}),
		);

		replies.forEach((reply, i) => {
			expect(reply.status, reply.text).toBe(200);
			expect(reply.text).toContain(`Hello, User-${i}! Welcome to Stockroom.`);
		});
	});

	it("rejects a blank name", async () => {
		const reply = await callTool(1, "greet", { name: "   " });
		expect(reply.result.isError).toBe(true);
	});
});

describe("get_time", () => {
	it("defaults to UTC", async () => {
		const reply = await callTool(1, "get_time", {});
		expect(reply.result.structuredContent?.timezone).toBe("UTC");
	});

	it("uses the requested zone", async () => {
		const reply = await callTool(1, "get_time", { timezone: "Asia/Karachi" });
		expect(reply.result.structuredContent?.timezone).toBe("Asia/Karachi");
	});

	it("explains an unknown zone", async () => {
		const reply = await callTool(1, "get_time", { timezone: "Mars/Olympus" });
		expect(reply.result.isError).toBe(true);
		expect(reply.result.content[0]?.text).toContain("IANA");
	});
});
