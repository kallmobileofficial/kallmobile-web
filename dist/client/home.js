const menuButton = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");

if (menuButton && mainNav) {
    const setMenuOpen = (isOpen) => {
        menuButton.setAttribute("aria-expanded", String(isOpen));
        menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
        mainNav.classList.toggle("is-open", isOpen);
    };

    menuButton.addEventListener("click", () => {
        setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });

    mainNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
            setMenuOpen(false);
            menuButton.focus();
        }
    });
}

const hero = document.querySelector(".hero");
const heroPrimaryButton = hero?.querySelector(".button-dark");

if (hero && heroPrimaryButton) {
    heroPrimaryButton.addEventListener("mouseenter", () => {
        hero.classList.add("is-dark");
    });

    heroPrimaryButton.addEventListener("mouseleave", () => {
        hero.classList.remove("is-dark");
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
        const bounds = glowSections.map((element) => element.getBoundingClientRect());
        const left = Math.min(...bounds.map((rect) => rect.left));
        const right = Math.max(...bounds.map((rect) => rect.right));
        const top = Math.min(...bounds.map((rect) => rect.top));
        const bottom = Math.max(...bounds.map((rect) => rect.bottom));
        const isWithinGlowArea = event.clientX >= left
            && event.clientX <= right
            && event.clientY >= top
            && event.clientY <= bottom;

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

bindPointerGlow([hero, document.querySelector(".plans-section")]);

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

            price.textContent = price.dataset[billing];
            period.textContent = billing === "yearly" ? "/yr" : "/mo";
        });

        if (billingNote) {
            billingNote.textContent = billing === "yearly"
                ? "Annual rates have not been provided yet; prices are marked TBD."
                : "All plan rates are TBD. Monthly and annual pricing will be announced soon.";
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
