const menuButton = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");

if (menuButton && mainNav) {
    const header = menuButton.closest(".site-header");
    const mobileLayout = window.matchMedia("(max-width: 980px)");
    const reduceMenuMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let closeTimer;
    const setMenuOpen = (isOpen, animateClose = true) => {
        const wasOpen = mainNav.classList.contains("is-open");
        window.clearTimeout(closeTimer);
        mainNav.classList.remove("is-closing");

        if (isOpen) mainNav.scrollTop = 0;
        if (!isOpen && wasOpen && animateClose && mobileLayout.matches && !reduceMenuMotion.matches) {
            mainNav.classList.add("is-closing");
            closeTimer = window.setTimeout(() => mainNav.classList.remove("is-closing"), 350);
        }

        menuButton.setAttribute("aria-expanded", String(isOpen));
        menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
        mainNav.classList.toggle("is-open", isOpen);
        mainNav.inert = mobileLayout.matches && !isOpen;
    };

    menuButton.addEventListener("click", () => {
        if (mobileLayout.matches) setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });

    header?.addEventListener("focusout", (event) => {
        if (mainNav.classList.contains("is-open") && event.relatedTarget && !header.contains(event.relatedTarget)) {
            setMenuOpen(false);
        }
    });

    mobileLayout.addEventListener("change", () => setMenuOpen(false, false));
    mainNav.inert = mobileLayout.matches;

    header?.querySelectorAll(".brand, .main-nav a").forEach((link) => {
        link.addEventListener("click", (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (link.target && link.target !== "_self") return;

            const destination = new URL(link.href);
            const currentPage = new URL(window.location.href);
            if (!destination.hash) return;
            destination.hash = "";
            currentPage.hash = "";
            if (destination.href === currentPage.href) setMenuOpen(false, false);
        });
    });

    // Keep the menu covering the outgoing page until the browser swaps documents.
    window.addEventListener("pageshow", (event) => {
        if (event.persisted && mainNav.classList.contains("is-open")) setMenuOpen(false, false);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && mainNav.classList.contains("is-open")) {
            setMenuOpen(false);
            menuButton.focus();
        }
    });
}

const faqSummaries = document.querySelectorAll(".faq-list details > summary");

if (faqSummaries.length) {
    const reducedFaqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    faqSummaries.forEach((summary) => {
        const question = summary.parentElement;
        let animation;

        summary.addEventListener("click", (event) => {
            if (event.defaultPrevented || typeof question.animate !== "function") return;

            event.preventDefault();
            const opening = !question.open || question.classList.contains("is-closing");
            const startHeight = question.getBoundingClientRect().height;
            animation?.cancel();

            if (reducedFaqMotion.matches) {
                question.open = opening;
                question.classList.remove("is-closing");
                return;
            }

            question.open = true;
            question.classList.toggle("is-closing", !opening);
            const endHeight = (opening ? question : summary).getBoundingClientRect().height;

            const nextAnimation = question.animate(
                [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
                { duration: opening ? 300 : 230, easing: "cubic-bezier(0.25, 0.8, 0.25, 1)", fill: "both" },
            );

            animation = nextAnimation;
            nextAnimation.onfinish = () => {
                if (animation !== nextAnimation) return;

                question.open = opening;
                question.classList.remove("is-closing");
                nextAnimation.cancel();
                animation = undefined;
            };
        });
    });
}

const bindPointerGlow = (elements) => {
    const glowSections = elements.filter((element) => element instanceof HTMLElement);

    if (glowSections.length === 0
        || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return;
    }

    const setGlowActive = (isActive) => {
        glowSections.forEach((element) => {
            element.classList.toggle("has-pointer-glow", isActive);
        });
    };

    document.addEventListener("pointermove", (event) => {
        const isWithinGlowArea = glowSections.some((element) => {
            const bounds = element.getBoundingClientRect();
            const sideBleed = element.matches(".plans-section")
                ? Math.max(0, (window.innerWidth - bounds.width) / 2)
                : 0;

            return event.clientX >= bounds.left - sideBleed
                && event.clientX <= bounds.right + sideBleed
                && event.clientY >= bounds.top
                && event.clientY <= bounds.bottom;
        });

        setGlowActive(isWithinGlowArea);

        if (isWithinGlowArea) {
            document.documentElement.style.setProperty("--pointer-x", `${event.clientX}px`);
            document.documentElement.style.setProperty("--pointer-y", `${event.clientY}px`);
        }
    });

    document.addEventListener("pointerout", (event) => {
        if (event.relatedTarget === null) {
            setGlowActive(false);
        }
    });
    window.addEventListener("blur", () => setGlowActive(false));
};

bindPointerGlow([document.querySelector(".plans-section")]);

const faqQuestionMarks = document.querySelector("[data-question-marks]");
const faqTitle = document.querySelector("#faq-title");

if (faqQuestionMarks instanceof HTMLElement
    && faqTitle instanceof HTMLElement
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let markCount = faqQuestionMarks.textContent.length;
    let hasStarted = false;
    const countSequence = [0, 3, 0, 2, 0, 3, 1, 3, 0, 2, 1, 3, 0, 1];
    let nextCountIndex = 0;

    const randomDelay = (minimum, maximum) => (
        minimum + Math.floor(Math.random() * (maximum - minimum + 1))
    );

    const animateTowardCount = (targetCount) => {
        if (markCount < targetCount) {
            markCount += 1;
            faqQuestionMarks.textContent = "?".repeat(markCount);
            window.setTimeout(
                () => animateTowardCount(targetCount),
                randomDelay(150, 320),
            );
        } else if (markCount > targetCount) {
            markCount -= 1;
            faqQuestionMarks.textContent = "?".repeat(markCount);
            window.setTimeout(
                () => animateTowardCount(targetCount),
                randomDelay(110, 230),
            );
        } else {
            window.setTimeout(chooseNextCount, randomDelay(550, 1400));
        }
    };

    const chooseNextCount = () => {
        const targetCount = countSequence[nextCountIndex];
        nextCountIndex = (nextCountIndex + 1) % countSequence.length;
        animateTowardCount(targetCount);
    };

    const startTyping = () => {
        if (hasStarted) {
            return;
        }

        hasStarted = true;
        faqQuestionMarks.classList.add("is-typing");
        window.setTimeout(chooseNextCount, randomDelay(450, 900));
    };

    if ("IntersectionObserver" in window) {
        const faqQuestionObserver = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                faqQuestionObserver.disconnect();
                startTyping();
            }
        }, { threshold: 0.25 });
        faqQuestionObserver.observe(faqTitle);
    } else {
        startTyping();
    }
}

const billingButtons = document.querySelectorAll("[data-billing]");
const planCards = document.querySelectorAll("[data-plan]");
const billingNote = document.querySelector("#billing-note");

billingButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const billing = button.dataset.billing;

        billingButtons.forEach((option) => {
            option.setAttribute("aria-pressed", String(option === button));
        });

        planCards.forEach((card) => {
            const price = card.querySelector(".price-value");
            const period = card.querySelector(".price-period");
            const planLink = card.querySelector(".plan-link");

            price.textContent = price.dataset[billing];
            period.textContent = billing === "yearly" ? "/yr" : "/mo";
            const signupUrl = new URL(planLink.href);
            signupUrl.searchParams.set("billing", billing);
            planLink.href = signupUrl.href;
        });

        if (billingNote) {
            billingNote.textContent = billing === "yearly"
                ? "Annual rates have not been provided yet; prices are marked TBD."
                : "Unlimited is $15/month. Other rates are pending.";
        }
    });
});

const coverageForm = document.querySelector("#coverage-form");
const zipInput = document.querySelector("#zip-code");
const coverageFeedback = document.querySelector("#coverage-feedback");

if (coverageForm && zipInput && coverageFeedback) {
    coverageForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const zipCode = zipInput.value.trim();

        if (!/^\d{5}$/.test(zipCode)) {
            zipInput.setAttribute("aria-invalid", "true");
            coverageFeedback.classList.add("is-error");
            coverageFeedback.textContent = "Enter a valid 5-digit ZIP code.";
            zipInput.focus();
            return;
        }

        zipInput.removeAttribute("aria-invalid");
        coverageFeedback.classList.remove("is-error");
        coverageFeedback.textContent = `Demo only: live coverage for ${zipCode} cannot be confirmed here yet. Please check with Kall before choosing a plan.`;
    });
}
