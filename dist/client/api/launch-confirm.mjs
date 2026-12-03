import { readText } from "../form-request.mjs";
import { hashConfirmationToken, signupDatabase } from "../launch-confirmation.mjs";

const tokenFormat = /^[A-Za-z0-9_-]{43}$/;
const invalidLink = "This link is invalid, expired, or already used.";
const homeLink = '<p><a href="/">Back to Kall</a></p>';

function page(status, title, body, headers) {
    return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${title} | Kall</title>
<style>body{font:1.125rem/1.5 system-ui,sans-serif;margin:12vh auto 2rem;padding:0 1.5rem;max-width:35rem;background:#f8f7f2;color:#162321}.brand-accent{display:block}h1{line-height:1.15}a{color:inherit}button{background:#162321;color:#fff;border:0;border-radius:999px;padding:.75rem 1.25rem;font:inherit;font-weight:600;cursor:pointer}</style>
</head><body><main><img class="brand-accent" src="/kall-email-accent.png" width="72" height="38" alt=""><h1>${title}</h1>${body}</main></body></html>`, {
        status,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
            "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
            ...headers,
        },
    });
}

function confirmationForm(token) {
    return `<form action="/api/launch-confirm" method="post">
        <input type="hidden" name="token" value="${token}">
        <button type="submit">Confirm email</button>
    </form>`;
}

export default {
    async fetch(request) {
        if (request.method === "GET") {
            const token = new URL(request.url).searchParams.get("token") ?? "";
            if (!tokenFormat.test(token)) return page(400, invalidLink, homeLink);
            return page(200, "Confirm your Kall signup", `<p>Confirm your email to join the launch updates list.</p>${confirmationForm(token)}`);
        }
        if (request.method !== "POST") return page(405, "Method not supported", homeLink, { Allow: "GET, POST" });
        if (request.headers.get("Sec-Fetch-Site") === "cross-site") return page(403, invalidLink, homeLink);

        let token;
        try {
            token = new URLSearchParams(await readText(request, 256)).get("token") ?? "";
            if (!tokenFormat.test(token)) return page(400, invalidLink, homeLink);
        } catch {
            return page(400, invalidLink, homeLink);
        }

        try {
            const confirmed = await signupDatabase("confirm_launch_signup", { confirmation_hash: hashConfirmationToken(token) });
            if (confirmed) return page(200, "You’re on the list", `<p>Your email is confirmed for Kall launch updates.</p>${homeLink}`);
            return page(400, invalidLink, '<p><a href="/sign-up/">Request a new confirmation email</a></p>');
        } catch {
            console.error("Launch signup could not be confirmed");
            return page(503, "We couldn’t confirm your email", `<p>Please try again.</p>${confirmationForm(token)}`);
        }
    },
};
