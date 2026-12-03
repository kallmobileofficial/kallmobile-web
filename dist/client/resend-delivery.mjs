export async function sendEmail(message, idempotencyKey) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || !message.from) throw new Error("Email delivery is not configured");

    const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    const receipt = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers,
        body: JSON.stringify(message),
        signal: AbortSignal.timeout(5000),
        redirect: "error",
    });
    if (!receipt.ok || !(await receipt.json())?.id) throw new Error(`Email provider returned ${receipt.status}`);
}
