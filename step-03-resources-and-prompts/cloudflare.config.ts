import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-03",
		// UTC date the step was created; Cloudflare rejects a future date.
		compatibilityDate: "2026-12-14",
		entrypoint,
		env: {
			// KV namespace learn-mcp-step-03-notes. An ID is not a secret.
			NOTES: bindings.kv({ id: "599e355c7c4f4adb887e1aa31fb2d01c" }),
		},
	},
});
