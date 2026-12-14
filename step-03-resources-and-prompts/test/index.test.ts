import { createMcpHandler } from "agents/mcp/server";
import { env, exports } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createServer } from "../src/server.ts";

const PROTOCOL = "2026-07-28";
const META = {
	"io.modelcontextprotocol/protocolVersion": PROTOCOL,
	"io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
	"io.modelcontextprotocol/clientCapabilities": {},
};

type ToolResult = {
	isError?: boolean;
	content: { type: string; text: string }[];
	structuredContent?: unknown;
};

async function post(body: unknown, headers: Record<string, string> = {}) {
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			...headers,
		},
		body: JSON.stringify(body),
	});
	const text = await response.text();
	// The reply is plain JSON, or one SSE "data:" line carrying the same JSON.
	const json = text.startsWith("{") ? text : (text.match(/^data: (.*)$/m)?.[1] ?? "");
	expect(response.status, text).toBe(200);
	return JSON.parse(json) as { id: number; result: ToolResult };
}

/** Sends one self-describing tools/call request, as the 2026-07-28 spec defines it. */
async function callTool(name: string, args: Record<string, unknown>) {
	const { result } = await post(
		{
			jsonrpc: "2.0",
			id: 1,
			method: "tools/call",
			params: {
				name,
				arguments: args,
				_meta: META,
			},
		},
		{ "mcp-protocol-version": PROTOCOL, "mcp-method": "tools/call", "mcp-name": name },
	);
	return {
		isError: result.isError === true,
		text: result.content[0]?.text ?? "",
		json: result.content[1]?.text,
		data: result.structuredContent,
	};
}

// biome-ignore lint/suspicious/noExplicitAny: each tool has its own result shape
const data = (r: { data?: unknown }) => r.data as any;

// Storage is shared by the tests in this file, so each uses its own customer name.
describe("notes tools", () => {
	it("creates, lists, reads and deletes a note", async () => {
		const created = data(
			await callTool("create_note", {
				customer: "Karachi Foods",
				text: "Called Ali, wants a price list on Friday",
				category: "call",
			}),
		);

		const listed = data(await callTool("list_notes", { customer: "karachi" }));
		expect(listed.matched).toBe(1);
		expect(listed.notes[0].id).toBe(created.id);

		expect(data(await callTool("get_note", { id: created.id }))).toEqual(created);

		const deleted = await callTool("delete_note", { id: created.id });
		expect(data(deleted)).toEqual({ deleted: created.id, customer: "Karachi Foods" });
		expect(deleted.text).toContain("Karachi Foods");
		const gone = await callTool("get_note", { id: created.id });
		expect(gone.isError).toBe(true);
		expect(gone.text).toContain("list_notes");
	});

	it("keeps 20 concurrent creates apart", async () => {
		const texts = Array.from({ length: 20 }, (_, i) => `Note number ${i}`);
		const created = await Promise.all(
			texts.map(async (text) =>
				data(await callTool("create_note", { customer: "Concurrent Co", text })),
			),
		);

		expect(new Set(created.map((n) => n.id)).size).toBe(20);
		const read = await Promise.all(
			created.map(async (n) => data(await callTool("get_note", { id: n.id }))),
		);
		expect(read.map((n) => n.text)).toEqual(texts);
	});

	it("lists newest first, filters by category and applies the limit", async () => {
		for (const [text, category] of [
			["first", "visit"],
			["second", "call"],
			["third", "visit"],
		]) {
			await callTool("create_note", { customer: "Order Traders", text, category });
			await new Promise((resolve) => setTimeout(resolve, 5));
		}

		const visits = data(
			await callTool("list_notes", { customer: "Order", category: "visit", limit: 1 }),
		);
		expect(visits.matched).toBe(2);
		expect(visits.notes.map((n: { preview: string }) => n.preview)).toEqual(["third"]);
	});

	it("accepts the longest allowed values in any script", async () => {
		const result = await callTool("create_note", {
			customer: "گ".repeat(80),
			text: "😀".repeat(1000),
		});
		expect(result.isError, result.text).toBe(false);
	});

	it.each([
		["create_note", { customer: " ", text: "x" }],
		["create_note", { customer: "A", text: "x".repeat(2001) }],
		["create_note", { customer: "A", text: "x", category: "email" }],
		["list_notes", { limit: 51 }],
		["get_note", { id: "note_1" }],
		["delete_note", { id: "note_0000000000000-deadbeef" }],
	])("rejects bad input to %s", async (name, args) => {
		expect((await callTool(name, args)).isError).toBe(true);
	});

	it("returns a summary, then the same data as JSON and structured content", async () => {
		const result = await callTool("create_note", { customer: "Shape Co", text: "x" });
		expect(result.text).toMatch(/^Saved other note for Shape Co \(note_/);
		expect(JSON.parse(result.json ?? "")).toEqual(result.data);
	});

	it.each([
		["list_notes", { custmer: "Ali" }, "custmer"],
		["create_note", { customer: "A", text: "x", catgory: "call" }, "catgory"],
	])("rejects a misspelled argument to %s", async (name, args, key) => {
		const result = await callTool(name, args);
		expect(result.isError).toBe(true);
		expect(result.text).toContain(key);
	});

	// Older clients send no per-request _meta, and on that path the handler refuses
	// a server that is still serving another request. This catches a shared server.
	it("keeps 20 concurrent older-protocol callers apart", async () => {
		const replies = await Promise.all(
			Array.from({ length: 20 }, (_, id) =>
				post({
					jsonrpc: "2.0",
					id,
					method: "tools/call",
					params: { name: "list_notes", arguments: {} },
				}),
			),
		);
		replies.forEach((r, i) => expect(r.id).toBe(i));
	});
});

describe("failures", () => {
	const missing = "note_0000000000000-deadbeef";
	const secret = "KV failed: internal reference abc123";

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it.each([
		["list_notes", "list", {}, "Try once more"],
		["get_note", "get", { id: missing }, "Try once more"],
		["create_note", "put", { customer: "A", text: "x" }, "call list_notes"],
		["delete_note", "get", { id: missing }, "safe to call delete_note again"],
	] as const)("hides storage errors from %s", async (name, method, args, advice) => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		vi.spyOn(env.NOTES, method).mockRejectedValueOnce(new Error(secret));

		const result = await callTool(name, args);

		expect(result.isError).toBe(true);
		expect(result.text).toContain(advice);
		expect(result.text).not.toContain("abc123");
	});

	it("explains a damaged record and lets it be deleted", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const id = "note_0000000000001-deadbeef";
		await env.NOTES.put("note:0000000000001-deadbeef", "not json");

		const read = await callTool("get_note", { id });
		expect(read.isError).toBe(true);
		expect(read.text).toContain("damaged");

		expect((await callTool("list_notes", {})).isError).toBe(false);
		expect(data(await callTool("delete_note", { id }))).toEqual({ deleted: id, customer: null });
	});
});

async function rpc(method: string, params: Record<string, unknown> = {}, name?: string) {
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": PROTOCOL,
			"mcp-method": method,
			...(name ? { "mcp-name": name } : {}),
		},
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { ...params, _meta: META } }),
	});
	const text = await response.text();
	const json = text.startsWith("{") ? text : (text.match(/^data: (.*)$/m)?.[1] ?? "");
	// biome-ignore lint/suspicious/noExplicitAny: each method has its own result shape
	return JSON.parse(json) as { result?: any; error?: { code: number; message: string } };
}

const read = (uri: string) => rpc("resources/read", { uri }, uri);

describe("note resources", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("offers the note://{id} template", async () => {
		const { result } = await rpc("resources/templates/list");
		expect(result.resourceTemplates[0].uriTemplate).toBe("note://{id}");
		expect(result.cacheScope).toBe("private");
	});

	it("lists a note and reads it with its customer and text", async () => {
		const note = data(
			await callTool("create_note", { customer: "Resource Co", text: "Wants a sample box" }),
		);
		const uri = `note://${note.id}`;

		const listed = (await rpc("resources/list")).result.resources;
		const entry = listed.find((r: { uri: string }) => r.uri === uri);
		expect(entry.title).toBe(`Resource Co · other · ${note.createdAt.slice(0, 10)}`);
		expect(entry.description).toBe("Wants a sample box");

		const { result } = await read(uri);
		expect(result.contents[0].text).toContain("Customer: Resource Co");
		expect(result.contents[0].text).toContain("Wants a sample box");
		expect(result.cacheScope).toBe("private");
	});

	it.each(["note://note_0000000000000-deadbeef", "note://nonsense"])(
		"reports %s as not found",
		async (uri) => {
			expect((await read(uri)).error?.code).toBe(-32602);
		},
	);

	it("hides storage errors", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		vi.spyOn(env.NOTES, "list").mockRejectedValueOnce(new Error("internal reference abc123"));
		const { error } = await rpc("resources/list");
		expect(error?.code).toBe(-32603);
		expect(error?.message).not.toContain("abc123");
	});

	// The stream itself can't be read here: the test runner shares one isolate with the
	// Worker and rejects the cross-request write. Check it with two curl commands.
	it("reports a list change after a create or delete, and not after a failure", async () => {
		const changed = vi.fn();
		const local = createMcpHandler(() => createServer(changed));
		const call = async (name: string, args: Record<string, unknown>) => {
			const response = await local.fetch(
				new Request("https://example.com/mcp", {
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
						id: 1,
						method: "tools/call",
						params: { name, arguments: args, _meta: META },
					}),
				}),
			);
			const text = await response.text();
			return text.match(/note_\d{13}-[0-9a-f]{8}/)?.[0] ?? "";
		};

		const id = await call("create_note", { customer: "Listen Co", text: "x" });
		expect(changed).toHaveBeenCalledTimes(1);
		await call("delete_note", { id });
		expect(changed).toHaveBeenCalledTimes(2);

		await call("delete_note", { id }); // already gone
		vi.spyOn(console, "error").mockImplementation(() => {});
		vi.spyOn(env.NOTES, "put").mockRejectedValueOnce(new Error("down"));
		await call("create_note", { customer: "Listen Co", text: "x" });
		expect(changed).toHaveBeenCalledTimes(2);
	});

	// Last, because it fills the shared storage.
	it("lists only the 100 newest notes", async () => {
		const metadata = {
			customer: "Bulk",
			category: "other",
			preview: "x",
			createdAt: "2026-01-01T00:00:00.000Z",
		};
		await Promise.all(
			Array.from({ length: 101 }, (_, i) =>
				env.NOTES.put(`note:9${String(i).padStart(12, "0")}-deadbeef`, "{}", { metadata }),
			),
		);
		expect((await rpc("resources/list")).result.resources).toHaveLength(100);
	});
});

describe("summarize_notes prompt", () => {
	const get = (args?: object) =>
		rpc("prompts/get", { name: "summarize_notes", arguments: args }, "summarize_notes");

	it("is listed with one optional tag argument", async () => {
		const { result } = await rpc("prompts/list");
		expect(result.prompts).toHaveLength(1);
		expect(result.prompts[0].name).toBe("summarize_notes");
		expect(result.prompts[0].arguments).toMatchObject([{ name: "tag", required: false }]);
	});

	it.each([undefined, {}, { tag: "" }])("covers all categories for %j", async (args) => {
		const { result } = await get(args);
		const text = result.messages[0].content.text;
		expect(text).toContain('list_notes with {"limit":50}');
		expect(text).toContain("get_note");
		expect(text).toContain("note://{id}");
	});

	it("filters by the tag and states the 7-day cutoff", async () => {
		vi.useFakeTimers({ now: new Date("2026-12-14T12:00:00Z"), toFake: ["Date"] });
		try {
			const { result } = await get({ tag: "follow_up" });
			const text = result.messages[0].content.text;
			expect(text).toContain('{"category":"follow_up","limit":50}');
			expect(text).toContain("since 2026-12-07T12:00:00.000Z");
		} finally {
			vi.useRealTimers();
		}
	});

	it.each([{ tag: "urgent" }, { tags: "call" }])("rejects %j", async (args) => {
		expect((await get(args)).error?.code).toBe(-32602);
	});
});
