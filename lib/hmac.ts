export async function signPayload(payload: string, secret: string): Promise<string> {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        "raw",
        enc.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
    return Array.from(new Uint8Array(sig))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
}

export async function verifySignature(
    payload: string,
    signature: string,
    secret: string
): Promise<boolean> {
    const expected = await signPayload(payload, secret);
    if (expected.length !== signature.length) return false;
    // timing-safe comparison (manual, 7it crypto.timingSafeEqual mch mawjoud f Web Crypto)
    let diff = 0;
    for (let i = 0; i < expected.length; i++) {
        diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    }
    return diff === 0;
}