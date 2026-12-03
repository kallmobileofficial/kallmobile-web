import { createHash } from "node:crypto";

export function hashConfirmationToken(token) {
    return createHash("sha256").update(token).digest("hex");
}

export async function signupDatabase(functionName, payload) {
    const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret } = process.env;
    if (!url || !secret) throw new Error("Signup database is not configured");

    const response = await fetch(new URL(`/rest/v1/rpc/${functionName}`, url), {
        method: "POST",
        headers: { apikey: secret, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
        redirect: "error",
    });
    if (!response.ok) throw new Error(`Signup database returned ${response.status}`);
    return (await response.json()) === true;
}
