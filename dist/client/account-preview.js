const accountPreview = document.querySelector("[data-account-preview]");

const params = new URLSearchParams(window.location.search);
const plans = new Map([
    ["essential", "Essential"],
    ["unlimited", "Unlimited"],
    ["unlimited-max", "Unlimited Max"],
]);
const planKey = params.get("plan");
const planPreview = accountPreview.querySelector("[data-account-plan]");
const planName = planPreview ? plans.get(planKey) : undefined;
const billing = params.get("billing") === "yearly" ? "yearly" : "monthly";
const fromApp = params.get("from") === "app" && !planName;

const returnLink = accountPreview.querySelector("[data-account-return]");

if (planName) {
    planPreview.querySelector("[data-plan-name]").textContent = planName;
    const billingCopy = billing === "yearly" ? "Yearly billing · pricing pending" : "Monthly billing · pricing pending";
    planPreview.querySelector("[data-plan-billing]").textContent =
        planKey === "unlimited" && billing === "monthly" ? "$15/month · in development" : billingCopy;
    planPreview.hidden = false;
    returnLink.href = "../index.html#plans";
    returnLink.textContent = "Back to plans";
}

if (fromApp) {
    document.querySelector("[data-account-back]").href = "../kall-app/";
    returnLink.href = "../kall-app/";
    returnLink.textContent = "Back to Kall App";
}

const updatesForm = accountPreview.querySelector(".account-updates");
const previewPage = window.location.pathname.match(/^\/(preview-[a-z-]+)\/?$/)?.[1];
const linkedPreview = params.get("source")?.match(/^preview-[a-z-]+$/)?.[0];
const signupSource = previewPage ?? linkedPreview ?? updatesForm.dataset.signupSource;
const previewTitles = new Map([
    ["preview-plans", "Plans"],
    ["preview-coverage", "Coverage"],
    ["preview-why-kall", "Why Kall"],
    ["preview-help", "Help Center"],
    ["preview-about", "About"],
    ["preview-careers", "Careers"],
    ["preview-activate", "Activate"],
]);
const previewTitle = previewTitles.get(signupSource);
if (previewTitle) {
    document.title = `${previewTitle} | Kall`;
}

const updatesEmail = updatesForm.querySelector("input");
const updatesButton = updatesForm.querySelector("button");
const updatesStatus = updatesForm.querySelector('[role="status"]');
const signupError = "We couldn’t start your signup. Please try again.";

updatesForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (updatesButton.disabled) return;

    updatesButton.disabled = true;
    updatesStatus.textContent = "Submitting…";

    try {
        const response = await fetch(updatesForm.action, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: updatesEmail.value.trim(), source_page: signupSource }),
        });
        const result = await response.json();
        if (!response.ok || (result.confirmation_requested !== true && result.subscribed !== true)) {
            updatesStatus.textContent = result.error || signupError;
            return;
        }
        updatesForm.reset();
        updatesStatus.textContent = result.confirmation_requested
            ? "Check your inbox for a confirmation email if you’re new to the list."
            : "You’re on the list for Kall launch updates.";
    } catch {
        updatesStatus.textContent = signupError;
    } finally {
        updatesButton.disabled = false;
    }
});

updatesButton.disabled = false;
