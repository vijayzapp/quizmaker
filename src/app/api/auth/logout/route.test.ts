import { describe, expect, it } from "vitest";
import { POST } from "./route";

describe("Phase 3: POST /api/auth/logout", () => {
	it("returns 200 with success true", async () => {
		const response = await POST(
			new Request("http://localhost/api/auth/logout", { method: "POST" }),
		);
		const data = await response.json();

		expect(response.status).toBe(200);
		expect(data).toEqual({ success: true });
	});
});
