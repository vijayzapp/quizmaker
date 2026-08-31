function bufferToHex(buffer: Uint8Array): string {
	return Array.from(buffer)
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
}

export async function hashPasswordClient(password: string): Promise<string> {
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(password),
	);
	return bufferToHex(new Uint8Array(digest));
}
