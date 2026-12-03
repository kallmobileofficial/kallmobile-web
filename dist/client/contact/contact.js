const form = document.querySelector(".contact-form");
const email = document.querySelector("#contact-email");
const topic = document.querySelector("#contact-topic");
const message = document.querySelector("#contact-message");
const status = document.querySelector("#contact-form-status");
const button = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;

    const body = message.value.trim();
    if (!body) {
        message.setCustomValidity("Enter a message.");
        message.reportValidity();
        return;
    }

    button.disabled = true;
    status.textContent = "Sending…";

    try {
        const response = await fetch(form.action, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.value.trim(), topic: topic.value, message: body }),
        });
        const result = await response.json();
        if (!response.ok || result.sent !== true) {
            status.textContent = result.error || "Your message couldn’t be sent. Try again or email us directly.";
            return;
        }

        form.reset();
        status.textContent = "Your message was sent.";
    } catch {
        status.textContent = "Your message couldn’t be sent. Try again or email us directly.";
    } finally {
        button.disabled = false;
    }
});

message.addEventListener("input", () => message.setCustomValidity(""));
button.disabled = false;
