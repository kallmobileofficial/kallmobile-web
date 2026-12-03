import { createRateLimiter, parseEmail, readJson, respond, validateRequest } from "../form-request.mjs";
import { sendEmail } from "../resend-delivery.mjs";

const supportAddress = "support@kallmobile.com";
const topics = new Set(["Kall App", "Kall Mobile", "Something else"]);
const deliveryError = "Your message couldn’t be sent. Try again or email us directly.";
const invalidMessage = "Enter a valid email, choose a topic, and write a message.";
const allowContact = createRateLimiter(40);

export default {
    async fetch(request) {
        const rejection = validateRequest(request, deliveryError);
        if (rejection) return rejection;

        let email, topic, message;
        try {
            const payload = await readJson(request, 8192);
            email = parseEmail(payload?.email);
            topic = typeof payload.topic === "string" ? payload.topic.trim() : "";
            message = typeof payload.message === "string" ? payload.message.trim() : "";
            if (!topics.has(topic) || !message || message.length > 1200) return respond(400, { error: invalidMessage });
        } catch {
            return respond(400, { error: invalidMessage });
        }

        const apiKey = process.env.RESEND_API_KEY;
        const from = process.env.RESEND_CONTACT_FROM;
        if (!apiKey || !from) return respond(503, { error: deliveryError });
        if (!allowContact(request)) {
            return respond(429, { error: "Too many messages. Try again in a few minutes or email us directly." });
        }

        try {
            await sendEmail({ from, to: [supportAddress], reply_to: email, subject: `Kall contact: ${topic}`, text: message });
            return respond(200, { sent: true });
        } catch {
            console.error("Contact email delivery request failed");
        }
        return respond(503, { error: deliveryError });
    },
};
