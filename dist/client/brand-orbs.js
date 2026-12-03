(() => {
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
})();
