const menuButton = document.querySelector(".menu-toggle");
const appNav = document.querySelector("#main-nav");

if (menuButton && appNav) {
    const setMenuOpen = (isOpen) => {
        menuButton.setAttribute("aria-expanded", String(isOpen));
        menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
        appNav.classList.toggle("is-open", isOpen);
    };

    menuButton.addEventListener("click", () => {
        setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });

    appNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
            setMenuOpen(false);
            menuButton.focus();
        }
    });
}

const featureTrack = document.querySelector(".feature-track");
const carouselButtons = document.querySelectorAll(".carousel-button");

const heroOrbs = Array.from(document.querySelectorAll(".hero-orb"));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const orbTimers = new Map();

const stopOrbDrift = () => {
    orbTimers.forEach((timer) => window.clearTimeout(timer));
    orbTimers.clear();
    heroOrbs.forEach((orb) => {
        orb.style.setProperty("--drift-x", "0px");
        orb.style.setProperty("--drift-y", "0px");
    });
};

const scheduleOrbDrift = (orb, delay = Math.random() * 1200) => {
    const timer = window.setTimeout(() => {
        if (reducedMotion.matches) {
            return;
        }

        const randomOffset = () => `${Math.round(Math.random() * 160 - 80)}px`;
        orb.style.setProperty("--drift-x", randomOffset());
        orb.style.setProperty("--drift-y", randomOffset());
        scheduleOrbDrift(orb, 1800 + Math.random() * 3200);
    }, delay);

    orbTimers.set(orb, timer);
};

if (heroOrbs.length > 0) {
    if (!reducedMotion.matches) {
        heroOrbs.forEach((orb) => scheduleOrbDrift(orb));
    }

    reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) {
            stopOrbDrift();
        } else {
            heroOrbs.forEach((orb) => scheduleOrbDrift(orb));
        }
    });
}

if (featureTrack instanceof HTMLElement) {
    carouselButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const firstCard = featureTrack.querySelector(".feature-card");
            if (!(firstCard instanceof HTMLElement)) {
                return;
            }

            const direction = button.dataset.direction === "next" ? 1 : -1;
            const cardGap = Number.parseFloat(getComputedStyle(featureTrack).columnGap) || 0;
            featureTrack.scrollBy({
                left: direction * (firstCard.getBoundingClientRect().width + cardGap),
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            });
        });
    });
}
