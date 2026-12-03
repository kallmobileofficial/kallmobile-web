import { randomBytes } from "node:crypto";
import { createRateLimiter, parseEmail, readJson, respond, validateRequest } from "../form-request.mjs";
import { hashConfirmationToken, signupDatabase } from "../launch-confirmation.mjs";
import { launchConfirmationEmail } from "../launch-confirmation-email.mjs";
import { sendEmail } from "../resend-delivery.mjs";

const signupError = "We couldn’t start your signup. Please try again in a few minutes.";
const allowSignup = createRateLimiter(40);
const signupPages = new Set([
    "sign-up", "sign-in", "under-construction",
    "preview-plans", "preview-coverage", "preview-why-kall", "preview-help",
    "preview-about", "preview-careers", "preview-activate",
]);

export default {
    async fetch(request) {
        const rejection = validateRequest(request, signupError);
        if (rejection) return rejection;

        let email, sourcePage;
        try {
            const body = await readJson(request, 2048);
            email = parseEmail(body?.email).toLowerCase();
            sourcePage = signupPages.has(body.source_page) ? body.source_page : null;
        } catch {
            return respond(400, { error: "Enter a valid email address." });
        }

        const { RESEND_API_KEY: apiKey, RESEND_SIGNUP_FROM: from, KALL_PUBLIC_ORIGIN: origin } = process.env;
        if (!apiKey || !from || !origin) return respond(503, { error: signupError });

        if (!allowSignup(request)) return respond(429, { error: "Too many attempts. Try again in a few minutes." });

        try {
            const token = randomBytes(32).toString("base64url");
            const tokenHash = hashConfirmationToken(token);
            const link = new URL("/api/launch-confirm", origin);
            if (link.protocol !== "https:") return respond(503, { error: signupError });
            link.searchParams.set("token", token);

            const reserved = await signupDatabase("request_launch_confirmation", {
                signup_email: email,
                signup_source: sourcePage,
                confirmation_hash: tokenHash,
            });
            if (reserved) {
                await sendEmail({
                    from,
                    to: [email],
                    ...launchConfirmationEmail(link),
                }, `launch-confirmation-${tokenHash}`);
            }
            return respond(200, { confirmation_requested: true });
        } catch {
            console.error("Launch confirmation request failed");
        }
        return respond(503, { error: signupError });
    },
};
