import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// Tool names, descriptions and schemas are what the model reads to choose a tool.

const GreetInput = z.object({
	name: z.string().trim().min(1).max(100).describe("Name of the person to greet"),
});

const GreetOutput = z.object({
	greeting: z.string(),
});

const TimeInput = z.object({
	timezone: z
		.string()
		.trim()
		.max(64)
		.optional()
		.describe("IANA time zone such as Asia/Karachi or Europe/London. Defaults to UTC."),
});

const TimeOutput = z.object({
	timezone: z.string(),
	local: z.string().describe("Date and time in that time zone, written for people"),
	utc: z.string().describe("The same instant in ISO 8601, UTC"),
});

/** Formats `now` in the given zone, or returns null if the zone does not exist. */
function formatInZone(now: Date, timezone: string): string | null {
	try {
		return new Intl.DateTimeFormat("en-GB", {
			timeZone: timezone,
			dateStyle: "full",
			timeStyle: "long",
		}).format(now);
	} catch (error) {
		// Intl throws RangeError for an unknown zone. Anything else is a real bug.
		if (error instanceof RangeError) return null;
		throw error;
	}
}

/**
 * Builds a new server for one request. It must stay a factory: a server shared
 * between requests would share request state between users.
 */
export function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

	server.registerTool(
		"greet",
		{
			title: "Greet a person",
			description:
				"Return a friendly greeting for a named person. Use when the user asks to greet or welcome someone. Not for questions about the time or date.",
			inputSchema: GreetInput,
			outputSchema: GreetOutput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		({ name }) => {
			const greeting = `Hello, ${name}! Welcome to Stockroom.`;
			return {
				content: [{ type: "text", text: greeting }],
				structuredContent: { greeting },
			};
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Return the current date and time, optionally in a given IANA time zone. Use for any question about what time or date it is now.",
			inputSchema: TimeInput,
			outputSchema: TimeOutput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		({ timezone = "UTC" }) => {
			const now = new Date();
			const local = formatInZone(now, timezone);

			if (local === null) {
				// A tool error the model can read and correct, not a protocol failure.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `Unknown time zone "${timezone}". Use an IANA name such as Asia/Karachi, or omit it for UTC.`,
						},
					],
				};
			}

			const result = { timezone, local, utc: now.toISOString() };
			return {
				content: [{ type: "text", text: `${local} (${timezone})` }],
				structuredContent: result,
			};
		},
	);

	return server;
}
