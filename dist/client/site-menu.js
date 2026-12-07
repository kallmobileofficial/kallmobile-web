(() => {
    const root = document.documentElement;
    const mobile = window.matchMedia("(max-width: 980px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const transitionKey = "kall-menu-destination";
    const visitKey = "kall-site-opened";

    try {
        const destination = sessionStorage.getItem(transitionKey);
        sessionStorage.removeItem(transitionKey);
        const navigation = window.performance.getEntriesByType("navigation")[0];
        const firstVisit = !sessionStorage.getItem(visitKey) && (!navigation || navigation.type === "navigate");
        sessionStorage.setItem(visitKey, "true");

        const fromMobileMenu = destination === window.location.href && mobile.matches;
        if (!reducedMotion.matches) {
            if (fromMobileMenu) root.dataset.menuPageTransition = "in";
            else if (firstVisit) root.dataset.menuPageTransition = "opening";
        }
    } catch {
        // Navigation works when storage is unavailable.
    }

    root.addEventListener("animationend", (event) => {
        if (event.animationName !== "menu-page-reveal") return;
        const transition = root.dataset.menuPageTransition;
        const finished = transition === "in" && event.target.matches("body > main")
            || transition === "opening" && event.target.matches(".hero[data-opening-reveal]");
        if (finished) {
            delete root.dataset.menuPageTransition;
        }
    });

    document.addEventListener("DOMContentLoaded", () => {
        const menuButton = document.querySelector(".menu-toggle");
        const nav = document.querySelector("#main-nav");
        if (!menuButton || !nav) return;

        const header = menuButton.closest(".site-header");
        let closeTimer;
        let navigationTimer;
        let navigating = false;
        const setMenuOpen = (isOpen, animate = true) => {
            const wasOpen = nav.classList.contains("is-open");
            window.clearTimeout(closeTimer);
            nav.classList.remove("is-closing");

            if (isOpen) nav.scrollTop = 0;
            if (!isOpen && wasOpen && animate && mobile.matches && !reducedMotion.matches) {
                nav.classList.add("is-closing");
                closeTimer = window.setTimeout(() => nav.classList.remove("is-closing"), 350);
            }

            menuButton.setAttribute("aria-expanded", String(isOpen));
            menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
            nav.classList.toggle("is-open", isOpen);
            nav.inert = mobile.matches && !isOpen;
        };

        menuButton.addEventListener("click", () => {
            if (mobile.matches && !navigating) setMenuOpen(!nav.classList.contains("is-open"));
        });

        header?.addEventListener("focusout", (event) => {
            if (nav.classList.contains("is-open") && event.relatedTarget && !header.contains(event.relatedTarget)) {
                setMenuOpen(false);
            }
        });

        header?.querySelectorAll(".brand, .main-nav a").forEach((link) => {
            link.addEventListener("click", async (event) => {
                if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
                if (!mobile.matches) return;
                if (navigating) {
                    event.preventDefault();
                    return;
                }
                if (!nav.classList.contains("is-open")) return;

                const destination = new URL(link.href);
                const current = new URL(window.location.href);
                if (destination.origin !== current.origin || !/^https?:$/.test(destination.protocol)) return;

                const samePage = destination.pathname === current.pathname && destination.search === current.search;
                if (samePage && (destination.hash || destination.href === current.href)) {
                    if (destination.href === current.href) event.preventDefault();
                    setMenuOpen(false);
                    menuButton.focus({ preventScroll: true });
                    return;
                }
                if (reducedMotion.matches) return;

                event.preventDefault();
                navigating = true;
                menuButton.focus({ preventScroll: true });
                root.dataset.menuPageTransition = "out";
                setMenuOpen(false);

                const slide = nav.getAnimations?.().find((animation) => animation.transitionProperty === "clip-path");
                if (slide) await slide.finished.catch(() => {});
                else await new Promise((resolve) => window.setTimeout(resolve, 350));

                // Hold the covered page for a beat before swapping documents.
                await new Promise((resolve) => window.setTimeout(resolve, 150));
                if (!navigating) return;

                try {
                    sessionStorage.setItem(transitionKey, destination.href);
                } catch {
                    // The outgoing fade can still run without storage.
                }

                // Recover the current page if the browser stays here after the request.
                navigationTimer = window.setTimeout(() => {
                    navigating = false;
                    delete root.dataset.menuPageTransition;
                }, 1800);
                window.location.assign(destination.href);
            });
        });

        mobile.addEventListener("change", () => setMenuOpen(false, false));
        nav.inert = mobile.matches;

        window.addEventListener("pageshow", (event) => {
            if (!event.persisted) return;
            window.clearTimeout(navigationTimer);
            navigating = false;
            delete root.dataset.menuPageTransition;
            setMenuOpen(false, false);
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && nav.classList.contains("is-open")) {
                setMenuOpen(false);
                menuButton.focus({ preventScroll: true });
            }
        });
    });
})();
