export function respond(status, body, headers) {
    return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function validateRequest(request, failureCopy) {
    if (request.method !== "POST") return respond(405, { error: "Use POST." }, { Allow: "POST" });
    if (request.headers.get("Sec-Fetch-Site") === "cross-site") return respond(403, { error: failureCopy });
    const contentType = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
    if (contentType !== "application/json") return respond(415, { error: failureCopy });
}

export async function readText(request, maxBytes) {
    let size = 0;
    const chunks = [];
    for await (const chunk of request.body) {
        size += chunk.byteLength;
        if (size > maxBytes) throw new Error("Form exceeds the request size limit");
        chunks.push(chunk);
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}

export async function readJson(request, maxBytes) {
    return JSON.parse(await readText(request, maxBytes));
}

export function parseEmail(input) {
    const email = typeof input === "string" ? input.trim() : "";
    if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) {
        throw new Error("Invalid email");
    }
    return email;
}

export function createRateLimiter(maxRequests) {
    const recentRequests = [];
    const requestWindow = 10 * 60 * 1000;

    return (request) => {
        const now = Date.now();
        while (recentRequests[0]?.expiresAt <= now) recentRequests.shift();

        const ip = request.headers.get("x-vercel-forwarded-for") ?? "unknown";
        if (recentRequests.length >= maxRequests || recentRequests.filter((entry) => entry.ip === ip).length >= 5) {
            return false;
        }
        recentRequests.push({ ip, expiresAt: now + requestWindow });
        return true;
    };
}
