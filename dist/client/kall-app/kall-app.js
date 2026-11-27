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
const heroOrbs = Array.from(document.querySelectorAll(".hero-orb"));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const orbTimers = new Map();

const heroPanel = document.querySelector(".hero");
const heroBackdrop = document.querySelector(".intro-hero-backdrop");
const heroPhone = document.querySelector(".hero-phone");
const heroWorldGap = document.querySelector(".hero-world-gap");

if (heroPanel instanceof HTMLElement && heroBackdrop instanceof HTMLElement) {
    const syncHeroLayout = () => {
        const bounds = heroPanel.getBoundingClientRect();
        const radius = getComputedStyle(heroPanel).borderTopLeftRadius;
        heroBackdrop.style.setProperty("--hero-panel-width", `${bounds.width}px`);
        heroBackdrop.style.setProperty("--hero-panel-height", `${bounds.height}px`);
        heroBackdrop.style.setProperty("--hero-panel-radius", `${radius} ${radius} 0 0`);

        if (heroPhone instanceof HTMLElement && heroWorldGap instanceof HTMLElement) {
            const phoneBounds = heroPhone.getBoundingClientRect();
            const phoneOverflow = Math.max(0, phoneBounds.bottom - bounds.bottom);
            heroWorldGap.style.setProperty("--hero-phone-gap", `${phoneOverflow + 24}px`);
        }
    };

    syncHeroLayout();
    const heroLayoutObserver = new ResizeObserver(syncHeroLayout);
    heroLayoutObserver.observe(heroPanel);
    if (heroPhone instanceof HTMLElement) {
        heroLayoutObserver.observe(heroPhone);
    }
}

const globeCanvas = document.querySelector(".world-globe-canvas");
const globeContext = globeCanvas instanceof HTMLCanvasElement ? globeCanvas.getContext("2d") : null;

if (globeCanvas instanceof HTMLCanvasElement && globeContext) {
    const conversations = [
        { city: "Paris", coordinates: [2.35, 48.86] },
        { city: "Buenos Aires", coordinates: [-58.38, -34.6] },
        { city: "New York", coordinates: [-74, 40.71] },
        { city: "São Paulo", coordinates: [-46.63, -23.55] },
    ];
    const conversationMessages = Array.from(document.querySelectorAll(".floating-message"));
    let activeConversation = 0;

    const landColors = {
        "North America": "#ed83b1",
        "South America": "#f4aa68",
        Europe: "#aa7ddd",
        Africa: "#e87581",
        Asia: "#79bdf0",
        Oceania: "#efc05a",
        Antarctica: "#c8bfba",
    };
    const landPoints = Object.entries(window.KALL_LAND_POINTS ?? {}).flatMap(([continent, points]) =>
        points.map(([longitude, latitude]) => ({ longitude, latitude, color: landColors[continent] ?? "#ed83b1" })),
    );

    let globeSize = 0;
    let globeVisible = true;
    let globeFrame = 0;
    let lastGlobeDraw = 0;
    let lastFrameTime = 0;
    let lastInteractionTime = 0;
    let manualYaw = 0;
    let manualPitch = 0;
    let yawVelocity = 0;
    let pitchVelocity = 0;
    let dragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let lastPointerTime = 0;
    const globeElement = globeCanvas.closest(".world-globe");
    const hasManualOffset = () => Math.abs(manualYaw) > 0.001 || Math.abs(manualPitch) > 0.001;

    const drawGlobe = (time = 0) => {
        const size = globeCanvas.clientWidth;
        if (!size) return;

        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const pixelSize = Math.round(size * pixelRatio);
        if (globeCanvas.width !== pixelSize || globeCanvas.height !== pixelSize) {
            globeCanvas.width = pixelSize;
            globeCanvas.height = pixelSize;
        }
        globeContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        globeContext.clearRect(0, 0, size, size);

        const center = size / 2;
        const radius = size * 0.485;
        const rotation = (reducedMotion.matches ? -0.45 : time * 0.000063) + manualYaw;
        const pitch = manualPitch;
        const project = (longitude, latitude) => {
            const lat = latitude * Math.PI / 180;
            const lon = longitude * Math.PI / 180 + rotation;
            const x = Math.cos(lat) * Math.sin(lon);
            const y = Math.sin(lat);
            const z = Math.cos(lat) * Math.cos(lon);
            const tippedY = y * Math.cos(pitch) - z * Math.sin(pitch);
            const depth = y * Math.sin(pitch) + z * Math.cos(pitch);
            return {
                x: center + radius * x,
                y: center - radius * tippedY,
                depth,
            };
        };

        globeContext.save();
        globeContext.beginPath();
        globeContext.arc(center, center, radius, 0, Math.PI * 2);
        globeContext.clip();

        for (const landPoint of landPoints) {
            const point = project(landPoint.longitude, landPoint.latitude);
            if (point.depth <= 0) continue;
            const dotRadius = 0.9 + point.depth * 0.22;
            globeContext.beginPath();
            globeContext.arc(point.x, point.y, dotRadius, 0, Math.PI * 2);
            globeContext.fillStyle = landPoint.color;
            globeContext.globalAlpha = 0.8 + point.depth * 0.18;
            globeContext.fill();
        }

        const marker = project(...conversations[activeConversation].coordinates);
        if (marker.depth > 0) {
            globeContext.beginPath();
            globeContext.arc(marker.x, marker.y, 8, 0, Math.PI * 2);
            globeContext.fillStyle = "rgba(115, 190, 244, 0.24)";
            globeContext.fill();
            globeContext.beginPath();
            globeContext.arc(marker.x, marker.y, 3.5, 0, Math.PI * 2);
            globeContext.fillStyle = "#73bef4";
            globeContext.fill();
        }

        globeContext.restore();
        globeSize = size;
    };

    const animateGlobe = (time) => {
        if (globeVisible && !document.hidden && (!reducedMotion.matches || dragging || hasManualOffset())) {
            const delta = Math.min(48, lastFrameTime ? time - lastFrameTime : 16);
            lastFrameTime = time;
            if (!dragging && time - lastInteractionTime < 3200) {
                manualYaw += yawVelocity * delta;
                manualPitch = Math.max(-1.2, Math.min(1.2, manualPitch + pitchVelocity * delta));
                const decay = Math.pow(0.9, delta / 16);
                yawVelocity *= decay;
                pitchVelocity *= decay;
            } else if (!dragging) {
                // Once the user lets go, glide back to the globe's starting orientation.
                const returnEase = 1 - Math.exp(-delta / 520);
                manualYaw *= 1 - returnEase;
                manualPitch *= 1 - returnEase;
                yawVelocity = 0;
                pitchVelocity = 0;
                if (!hasManualOffset()) {
                    manualYaw = 0;
                    manualPitch = 0;
                }
            }
            if (time - lastGlobeDraw >= 33) {
                drawGlobe(time);
                lastGlobeDraw = time;
            }
            globeFrame = window.requestAnimationFrame(animateGlobe);
        } else {
            globeFrame = 0;
        }
    };

    const noteGlobeInteraction = (time = performance.now()) => {
        lastInteractionTime = time;
        drawGlobe(time);
        lastGlobeDraw = time;
        startGlobe();
    };

    if (globeElement instanceof HTMLElement) {
        globeElement.addEventListener("pointerdown", (event) => {
            if (event.button !== 0) return;
            dragging = true;
            lastPointerX = event.clientX;
            lastPointerY = event.clientY;
            lastPointerTime = performance.now();
            yawVelocity = 0;
            pitchVelocity = 0;
            globeElement.classList.add("is-dragging");
            globeElement.setPointerCapture(event.pointerId);
            event.preventDefault();
        });

        globeElement.addEventListener("pointermove", (event) => {
            if (!dragging) return;
            const now = performance.now();
            const elapsed = Math.max(8, now - lastPointerTime);
            const yawDelta = ((event.clientX - lastPointerX) / Math.max(globeSize, 1)) * Math.PI * 2;
            const pitchDelta = ((event.clientY - lastPointerY) / Math.max(globeSize, 1)) * Math.PI;
            manualYaw += yawDelta;
            manualPitch = Math.max(-1.2, Math.min(1.2, manualPitch + pitchDelta));
            yawVelocity = yawDelta / elapsed;
            pitchVelocity = pitchDelta / elapsed;
            lastPointerX = event.clientX;
            lastPointerY = event.clientY;
            lastPointerTime = now;
            noteGlobeInteraction(now);
        });

        const stopDragging = (event) => {
            if (!dragging) return;
            dragging = false;
            globeElement.classList.remove("is-dragging");
            if (globeElement.hasPointerCapture(event.pointerId)) {
                globeElement.releasePointerCapture(event.pointerId);
            }
            noteGlobeInteraction();
        };

        globeElement.addEventListener("pointerup", stopDragging);
        globeElement.addEventListener("pointercancel", stopDragging);

        globeElement.addEventListener("keydown", (event) => {
            const turn = Math.PI / 18;
            if (event.key === "ArrowLeft") manualYaw -= turn;
            else if (event.key === "ArrowRight") manualYaw += turn;
            else if (event.key === "ArrowUp") manualPitch = Math.max(-1.2, manualPitch - turn);
            else if (event.key === "ArrowDown") manualPitch = Math.min(1.2, manualPitch + turn);
            else if (event.key === "Home") {
                manualYaw = 0;
                manualPitch = 0;
                yawVelocity = 0;
                pitchVelocity = 0;
            } else return;
            event.preventDefault();
            noteGlobeInteraction();
        });
    }

    const startGlobe = () => {
        if ((!reducedMotion.matches || dragging || hasManualOffset()) && globeVisible && !document.hidden && !globeFrame) {
            globeFrame = window.requestAnimationFrame(animateGlobe);
        }
    };

    drawGlobe();
    new ResizeObserver(() => {
        if (globeCanvas.clientWidth !== globeSize) drawGlobe(lastGlobeDraw);
    }).observe(globeCanvas);
    new IntersectionObserver(([entry]) => {
        globeVisible = entry.isIntersecting;
        if (globeVisible) startGlobe();
        else if (globeFrame) {
            window.cancelAnimationFrame(globeFrame);
            globeFrame = 0;
        }
    }).observe(globeCanvas);
    document.addEventListener("visibilitychange", startGlobe);
    reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) {
            if (globeFrame) window.cancelAnimationFrame(globeFrame);
            globeFrame = 0;
            drawGlobe();
        } else {
            startGlobe();
        }
    });
    startGlobe();

    if (conversationMessages.length > 1) {
        const cycleConversation = () => {
            conversationMessages[activeConversation]?.classList.remove("is-active");
            activeConversation = (activeConversation + 1) % conversationMessages.length;
            conversationMessages[activeConversation]?.classList.add("is-active");
            drawGlobe(performance.now());
            if (!document.hidden) window.setTimeout(cycleConversation, 5600);
        };

        const scheduleConversation = () => {
            if (!document.hidden) window.setTimeout(cycleConversation, 5600);
        };

        window.setTimeout(cycleConversation, 5600);
        document.addEventListener("visibilitychange", scheduleConversation);
    }
}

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
