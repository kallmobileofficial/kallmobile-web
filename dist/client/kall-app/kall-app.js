const menuButton = document.querySelector(".menu-toggle");
const appNav = document.querySelector("#main-nav");

if (menuButton && appNav) {
    const header = menuButton.closest(".site-header");
    const mobileLayout = window.matchMedia("(max-width: 980px)");
    const reduceMenuMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let closeTimer;
    const setMenuOpen = (isOpen, animateClose = true) => {
        const wasOpen = appNav.classList.contains("is-open");
        window.clearTimeout(closeTimer);
        appNav.classList.remove("is-closing");

        if (isOpen) appNav.scrollTop = 0;
        if (!isOpen && wasOpen && animateClose && mobileLayout.matches && !reduceMenuMotion.matches) {
            appNav.classList.add("is-closing");
            closeTimer = window.setTimeout(() => appNav.classList.remove("is-closing"), 350);
        }

        menuButton.setAttribute("aria-expanded", String(isOpen));
        menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
        appNav.classList.toggle("is-open", isOpen);
        appNav.inert = mobileLayout.matches && !isOpen;
    };

    menuButton.addEventListener("click", () => {
        if (mobileLayout.matches) setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });

    header?.addEventListener("focusout", (event) => {
        if (appNav.classList.contains("is-open") && event.relatedTarget && !header.contains(event.relatedTarget)) {
            setMenuOpen(false);
        }
    });

    mobileLayout.addEventListener("change", () => setMenuOpen(false, false));
    appNav.inert = mobileLayout.matches;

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
        if (event.persisted && appNav.classList.contains("is-open")) setMenuOpen(false, false);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && appNav.classList.contains("is-open")) {
            setMenuOpen(false);
            menuButton.focus();
        }
    });
}
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const scrollRevealElements = document.querySelectorAll("[data-scroll-reveal]");
const encryptionScrollTrack = document.querySelector(".encryption-scroll");

if (scrollRevealElements.length && !reducedMotion.matches && "IntersectionObserver" in window) {
    const viewportHeight = document.documentElement.clientHeight;
    const revealInset = Math.min(112, Math.round(viewportHeight * 0.2));
    const revealByTrigger = new Map();
    const waitingVisuals = new Map();
    const waitingForTransfer = new Set();
    const revealTarget = (target) => {
        const element = revealByTrigger.get(target);
        if (!element) return;

        if (element.hasAttribute("data-reveal-after-transfer") && encryptionScrollTrack
            && !reducedMotion.matches && !encryptionScrollTrack.classList.contains("has-completed-transfer")) {
            waitingForTransfer.add(target);
            return;
        }
        waitingForTransfer.delete(target);
        revealObserver.unobserve(target);
        revealByTrigger.delete(target);

        if (element.hasAttribute("data-scroll-reveal-visual")) {
            const copy = element.closest("section")?.querySelector("[data-scroll-reveal]:not([data-scroll-reveal-visual])");
            if (copy?.dataset.scrollReveal === "pending") {
                waitingVisuals.set(copy, element);
                return;
            }
        }

        element.dataset.scrollReveal = "revealed";
        const visual = waitingVisuals.get(element);
        if (visual) {
            visual.dataset.scrollReveal = "revealed";
            waitingVisuals.delete(element);
        }
    };
    const revealObserver = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
            if (isIntersecting) revealTarget(target);
            else waitingForTransfer.delete(target);
        }
    }, { rootMargin: `0px 0px -${revealInset}px 0px` });
    encryptionScrollTrack?.addEventListener("transfercomplete", () => {
        waitingForTransfer.forEach(revealTarget);
    }, { once: true });
    reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) waitingForTransfer.forEach(revealTarget);
    });

    for (const element of scrollRevealElements) {
        const trigger = element.querySelector(".display-heading, .world-globe") ?? element;
        const waitsForTransfer = encryptionScrollTrack && element.hasAttribute("data-reveal-after-transfer");
        if (!waitsForTransfer && trigger.getBoundingClientRect().top < viewportHeight - revealInset) continue;
        revealByTrigger.set(trigger, element);
    }
    for (const [trigger, element] of revealByTrigger) {
        element.dataset.scrollReveal = "pending";
        revealObserver.observe(trigger);
    }
}

const phonePrivacyToggle = document.querySelector(".profile-privacy-toggle");
const demoPhoneNumber = document.getElementById("demo-phone-number");
const demoPhoneRow = demoPhoneNumber?.closest(".profile-card-number");

if (phonePrivacyToggle && demoPhoneRow) {
    const blurTargets = demoPhoneRow.querySelectorAll(".profile-card-phone-value, small");
    phonePrivacyToggle.addEventListener("click", () => {
        const showNumber = phonePrivacyToggle.getAttribute("aria-expanded") === "false";
        const isTakingControl = !demoPhoneRow.classList.contains("is-manual") && !reducedMotion.matches;
        if (isTakingControl) {
            // Start the manual transition from the current frame of the automatic animation.
            for (const target of blurTargets) {
                const { filter, opacity } = window.getComputedStyle(target);
                target.style.filter = filter;
                target.style.opacity = opacity;
            }
        }

        demoPhoneRow.classList.add("is-manual");
        demoPhoneRow.classList.toggle("is-blurred", !showNumber);
        demoPhoneNumber.setAttribute("aria-hidden", String(!showNumber));
        phonePrivacyToggle.setAttribute("aria-expanded", String(showNumber));
        phonePrivacyToggle.setAttribute("aria-label", showNumber ? "Hide demo phone number" : "Show demo phone number");

        if (isTakingControl) {
            // Resolve the frozen frame before exposing the CSS transition's destination.
            void window.getComputedStyle(demoPhoneNumber).filter;
            for (const target of blurTargets) {
                target.style.removeProperty("filter");
                target.style.removeProperty("opacity");
            }
        }
    });
    phonePrivacyToggle.hidden = false;
}

const encryptionDemo = document.querySelector(".encryption-demo");

if (encryptionDemo) {
    const scrollTrack = encryptionDemo.closest(".encryption-scroll");
    const pinnedScene = scrollTrack?.querySelector(".encryption-pin");
    const ticker = encryptionDemo.querySelector(".encryption-ticker");
    const definitions = ticker.querySelector("defs");
    const sender = encryptionDemo.querySelector(".encryption-phone");
    const readable = ticker.querySelector(".encryption-readable");
    const scrambled = ticker.querySelector(".encryption-scrambled");
    const regions = ticker.querySelectorAll("clipPath rect");
    const svgNamespace = "http://www.w3.org/2000/svg";
    const previewDuration = 1500;
    const arrivalDuration = 1800;
    const speed = 0.078;

    const streamCurve = document.createElementNS(svgNamespace, "path");
    streamCurve.id = "encryption-stream";
    definitions.append(streamCurve);

    const messageLines = ["Kall-to-Kall", "messages are", "end-to-end", "encrypted."];
    const hexadecimal = "a6f92d03c5e7b148";
    const characters = messageLines.flatMap((text, line) => (
        Array.from(text, (character, column) => ({
            character,
            line,
            wordBreakAfter: column === text.length - 1 && line < messageLines.length - 1,
        }))
    )).map(({ character, line, wordBreakAfter }, index) => {
        const curve = document.createElementNS(svgNamespace, "path");
        curve.id = `encryption-character-${index}`;
        curve.setAttribute("d", "M 0 0 H 1000");
        definitions.append(curve);

        const label = document.createElementNS(svgNamespace, "text");
        const textPath = document.createElementNS(svgNamespace, "textPath");
        label.setAttribute("lengthAdjust", "spacingAndGlyphs");
        textPath.setAttribute("href", `#${curve.id}`);
        textPath.textContent = character === " " ? "\u00a0" : character;
        label.append(textPath);
        readable.append(label);
        return { curve, label, character, line, wordBreakAfter, y: 0, distance: 0, length: 0, delay: 0, arrival: 0 };
    });
    const departureOrder = [...characters].reverse();
    const exitSlot = departureOrder[0];
    let cipherLabels = [];

    let senderStages = [];
    let receiverStages = [];
    let exitRight = 0;
    let entryLeft = 0;
    let senderHandoffs = [];
    let receiverHandoffs = [];
    let streamExit = 0;
    let streamEntry = 0;
    let cipherWidth = 0;
    let streamLeft = 0;
    let streamGap = 0;
    let elapsed = 0;
    let cycleDuration = 0;
    let previousFrame;
    let frame;
    let visible = false;
    let hasStarted = false;

    const getStage = (travelTime, timing) => {
        const next = departureOrder.findIndex(glyph => glyph[timing] > travelTime);
        const index = next < 0 ? characters.length - 1 : Math.max(0, next - 1);
        const time = departureOrder[index][timing];
        const progress = next > 0 ? (travelTime - time) / (departureOrder[next][timing] - time) : 0;
        return { index, progress };
    };

    const positionText = () => {
        const travelTime = elapsed - previewDuration;
        const departure = getStage(travelTime, "delay");
        const arrivalStage = getStage(travelTime, "arrival");

        for (const [index, glyph] of characters.entries()) {
            const { label, distance, delay, arrival, length } = glyph;
            const offset = Math.min(distance, Math.max(0, (travelTime - delay) * speed));
            const onSender = travelTime < delay;
            const onReceiver = travelTime >= arrival;
            let x = 0;
            let y = 0;
            let opacity = 1;

            if (onSender || onReceiver) {
                const stages = onSender ? senderStages : receiverStages;
                const { index: stage, progress } = onSender ? departure : arrivalStage;
                const slot = stages[stage][index];
                const next = stages[stage + 1]?.[index] ?? slot;
                const changesLine = slot.y !== next.y;
                // Fade through the line break while the other letters keep sliding along their row.
                const rowSlot = changesLine && progress >= 0.5 ? next : slot;
                if (changesLine) opacity = Math.abs(1 - 2 * progress);
                const column = changesLine ? rowSlot.x : slot.x + (next.x - slot.x) * progress;
                x = column - (onSender ? exitRight - length / 2 : entryLeft + length / 2);
                y = rowSlot.y - (onSender ? exitSlot.y : characters[0].y);
            }

            label.setAttribute("opacity", opacity);
            label.setAttribute("transform", `translate(${x} ${y})`);
            label.firstElementChild.setAttribute("startOffset", offset);
        }

        const [firstExit, lastExit] = senderHandoffs;
        const [firstEntry, lastEntry] = receiverHandoffs;
        for (const [index, label] of cipherLabels.entries()) {
            const fraction = index / (cipherLabels.length - 1);
            const exitTime = firstExit + fraction * (lastExit - firstExit);
            const entryTime = firstEntry + fraction * (lastEntry - firstEntry);
            const progress = (travelTime - exitTime) / (entryTime - exitTime);
            const offset = streamExit + progress * (streamEntry - cipherWidth - streamExit);
            // Fade across the edge of the gap, leaving the phone frame clear.
            const visibleWidth = Math.min(offset + cipherWidth - streamExit, streamEntry - offset);
            const reveal = Math.max(0, Math.min(1, visibleWidth / cipherWidth));
            label.setAttribute("opacity", reveal * reveal * (3 - 2 * reveal));
            if (reveal === 0) continue;

            // Move whole glyphs along the curve so a bend cannot clip their outlines.
            const midpoint = offset + cipherWidth / 2;
            const point = streamCurve.getPointAtLength(midpoint);
            const ahead = streamCurve.getPointAtLength(midpoint + 1);
            const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
            const blue = Math.max(0, Math.min(100, (point.x - streamLeft) / streamGap * 100));
            label.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle})`);
            label.style.fill = `color-mix(in srgb, var(--orange), var(--blue) ${blue}%)`;
        }
    };

    const moveText = (now) => {
        if (previousFrame !== undefined) elapsed = (elapsed + now - previousFrame) % cycleDuration;
        previousFrame = now;
        positionText();
        frame = requestAnimationFrame(moveText);
    };

    const renderScrollFrame = () => {
        frame = undefined;
        if (reducedMotion.matches || !cycleDuration) return;

        const { top, height } = scrollTrack.getBoundingClientRect();
        const distance = height - pinnedScene.getBoundingClientRect().height;
        if (distance <= 0) return;

        const pinTop = parseFloat(getComputedStyle(pinnedScene).top);
        const progress = Math.max(0, Math.min(1, (pinTop - top) / distance));
        // Hold the readable message on each phone briefly at the ends of the scroll range.
        const transfer = Math.max(0, Math.min(1, (progress - 0.1) / 0.8));
        const nextElapsed = previewDuration - 1 + transfer * (cycleDuration - previewDuration - arrivalDuration + 2);
        if (elapsed !== nextElapsed) {
            elapsed = nextElapsed;
            positionText();
        }

        if (transfer === 1 && !scrollTrack.classList.contains("has-completed-transfer")) {
            scrollTrack.classList.add("has-completed-transfer");
            scrollTrack.dispatchEvent(new Event("transfercomplete"));
        }
    };

    const queueScrollFrame = () => {
        if (frame === undefined && !reducedMotion.matches) frame = requestAnimationFrame(renderScrollFrame);
    };

    const syncPlayback = () => {
        cancelAnimationFrame(frame);
        frame = undefined;
        if (pinnedScene) {
            queueScrollFrame();
            return;
        }

        previousFrame = undefined;
        if (visible && cycleDuration && !reducedMotion.matches) {
            frame = requestAnimationFrame(moveText);
        }
    };

    const layout = () => {
        const { width, height } = ticker.getBoundingClientRect();
        if (!width || !height) return;
        ticker.setAttribute("viewBox", `0 0 ${width} ${height}`);

        const phoneWidth = sender.getBoundingClientRect().width;
        const center = width / 2;
        const leftCenter = phoneWidth / 2;
        // The PNG includes transparent margins and a metal frame around the display.
        const senderScreenEdge = phoneWidth * 0.83;
        const receiverScreenEdge = width - senderScreenEdge;
        const senderFrameEdge = phoneWidth * 0.875;
        const receiverFrameEdge = width - senderFrameEdge;
        streamLeft = senderFrameEdge;
        streamGap = receiverFrameEdge - senderFrameEdge;
        const bend = (center - senderScreenEdge) * 0.56;
        const lineHeight = Math.min(23, height * 0.072);

        const clipBounds = [[0, senderScreenEdge], [receiverScreenEdge, width], [senderFrameEdge, receiverFrameEdge]];
        clipBounds.forEach(([start, end], index) => {
            regions[index].setAttribute("x", start);
            regions[index].setAttribute("width", end - start);
            regions[index].setAttribute("height", height);
        });

        const letterGap = -0.22;
        const wrapGap = lineHeight * 0.065;
        for (const glyph of characters) {
            const { label } = glyph;
            label.removeAttribute("textLength");
            glyph.length = label.getComputedTextLength();
        }
        // A line break already separates words. Reserve a space when they share a row.
        const wordGap = characters.find(glyph => glyph.character === " ").length;

        const lineStarts = [];
        const lineEnds = [];
        for (let line = 0; line <= exitSlot.line; line += 1) {
            const lineCharacters = characters.filter(glyph => glyph.line === line);
            const space = (lineCharacters.length - 1) * letterGap;
            const totalLength = lineCharacters.reduce((sum, glyph) => sum + glyph.length, 0);
            const scale = Math.min(1, (phoneWidth * 0.64 - space) / totalLength);
            let x = leftCenter - (totalLength * scale + space) / 2;
            lineStarts.push(x);
            for (const glyph of lineCharacters) {
                glyph.length *= scale;
                glyph.y = height * 0.46 + line * lineHeight;
                x += glyph.length + letterGap;
            }
            lineEnds.push(x - letterGap);
        }

        exitRight = lineEnds[exitSlot.line];
        senderStages = departureOrder.map((_, stage) => {
            const rowEnds = [...lineEnds];
            return characters.slice(0, characters.length - stage).reduceRight((slots, glyph, index) => {
                const { line, y } = characters[index + stage];
                const nextLine = characters[index + stage + 1]?.line;
                if (line === nextLine && glyph.wordBreakAfter) rowEnds[line] -= wordGap;
                slots[index] = { x: rowEnds[line] - glyph.length / 2, y };
                rowEnds[line] -= glyph.length + letterGap;
                return slots;
            }, []);
        });

        const receiverLeft = width - phoneWidth;
        entryLeft = receiverLeft + lineStarts[0];
        receiverStages = departureOrder.map((_, stage) => {
            const firstReceived = characters.length - 1 - stage;
            const rowStarts = lineStarts.map(x => receiverLeft + x);
            const slots = [];
            for (const [slotIndex, glyph] of characters.slice(firstReceived).entries()) {
                const { line, y } = characters[slotIndex];
                const index = firstReceived + slotIndex;
                slots[index] = { x: rowStarts[line] + glyph.length / 2, y };
                rowStarts[line] += glyph.length + letterGap;
                if (line === characters[slotIndex + 1]?.line && glyph.wordBreakAfter) rowStarts[line] += wordGap;
            }
            return slots;
        });

        const entryY = characters[0].y;
        const route = (length) => [
            `M ${exitRight - length} ${exitSlot.y} H ${center - bend}`,
            `C ${center + bend / 2} ${exitSlot.y}, ${center - bend / 2} ${entryY}, ${center + bend} ${entryY}`,
            `H ${entryLeft + length}`,
        ].join(" ");
        for (const { curve, label, length } of characters) {
            label.setAttribute("textLength", length);
            curve.setAttribute("d", route(length));
        }

        for (const [index, glyph] of departureOrder.entries()) {
            const leading = departureOrder[index - 1];
            // Preserve the timing of the readable letters on the two screens.
            glyph.delay = leading
                ? leading.delay + (leading.length
                    + (leading.line === glyph.line ? letterGap : wrapGap)) / speed
                : 0;
            glyph.distance = glyph.curve.getTotalLength() - glyph.length;
            glyph.arrival = glyph.distance / speed + glyph.delay;
        }

        const lastDeparture = departureOrder.at(-1);
        const streamLength = lastDeparture.delay * speed;
        const cipherFontSize = parseFloat(getComputedStyle(scrambled).fontSize);
        const cipherCount = Math.max(2, Math.floor(streamLength / (cipherFontSize * 0.71)) + 1);
        if (cipherLabels.length !== cipherCount) {
            cipherLabels = Array.from({ length: cipherCount }, (_, index) => {
                const label = document.createElementNS(svgNamespace, "text");
                label.setAttribute("lengthAdjust", "spacingAndGlyphs");
                label.setAttribute("text-anchor", "middle");
                label.setAttribute("dy", "0.3em");
                label.textContent = hexadecimal[hexadecimal.length - 1 - index % hexadecimal.length];
                return label;
            });
            scrambled.replaceChildren(...cipherLabels);
        }
        const streamPitch = streamLength / (cipherLabels.length - 1);
        cipherWidth = Math.min(cipherFontSize * 0.6, streamPitch * 0.82);
        for (const label of cipherLabels) label.setAttribute("textLength", cipherWidth);

        const gap = streamGap;
        const gapX = fraction => senderFrameEdge + gap * fraction;
        const exitY = exitSlot.y;
        const rise = exitY - entryY;
        const dipY = exitY + Math.min(rise * 0.62, gap * 0.16);
        const crestY = entryY - Math.min(rise * 0.5, gap * 0.13);
        const readableOrigin = exitRight - exitSlot.length;
        const readableLimit = entryLeft + exitSlot.length;
        const streamOrigin = Math.min(readableOrigin, senderFrameEdge - cipherWidth);
        const streamLimit = Math.max(readableLimit, receiverFrameEdge + cipherWidth);
        streamCurve.setAttribute("d", [
            `M ${streamOrigin} ${exitY} H ${senderFrameEdge}`,
            `C ${gapX(0.15)} ${exitY}, ${gapX(0.23)} ${dipY}, ${gapX(0.36)} ${dipY}`,
            `C ${gapX(0.57)} ${dipY}, ${gapX(0.47)} ${crestY}, ${gapX(0.69)} ${crestY}`,
            `C ${gapX(0.82)} ${crestY}, ${gapX(0.9)} ${entryY}, ${receiverFrameEdge} ${entryY}`,
            `H ${streamLimit}`,
        ].join(" "));
        streamExit = senderFrameEdge - streamOrigin;
        streamEntry = streamCurve.getTotalLength() - (streamLimit - receiverFrameEdge);
        // Match both ends of the symbol stream to the readable letters crossing the glass.
        const endpoints = [exitSlot, lastDeparture];
        senderHandoffs = endpoints.map(({ delay, length }) => delay + (senderScreenEdge - exitRight + length) / speed);
        receiverHandoffs = endpoints.map(({ arrival, length }) => arrival - (entryLeft + length - receiverScreenEdge) / speed);

        cycleDuration = previewDuration + lastDeparture.arrival + arrivalDuration;
        positionText();
        encryptionDemo.classList.add("is-ready");
        syncPlayback();
    };

    const scene = encryptionDemo.closest(".encryption-scene");
    const syncPinLayout = () => {
        const { top, height } = scene.getBoundingClientRect();
        const inset = top - pinnedScene.getBoundingClientRect().top;
        scrollTrack.style.setProperty("--encryption-scene-height", `${height}px`);
        scrollTrack.style.setProperty("--encryption-scene-inset", `${inset}px`);
        queueScrollFrame();
    };

    if (pinnedScene && scene) {
        scrollTrack.classList.add("is-scroll-driven");
        syncPinLayout();
        window.addEventListener("scroll", queueScrollFrame, { passive: true });
        window.addEventListener("resize", syncPinLayout);
    }

    const routeObserver = new ResizeObserver((entries) => {
        if (entries.some(({ target }) => target === encryptionDemo)) layout();
        if (entries.some(({ target }) => target !== encryptionDemo)) syncPinLayout();
    });
    routeObserver.observe(encryptionDemo);
    if (pinnedScene && scene) {
        routeObserver.observe(scene, { box: "border-box" });
        routeObserver.observe(scene.parentElement, { box: "border-box" });
        routeObserver.observe(pinnedScene.querySelector(".story-section-username"), { box: "border-box" });
    }

    if (!pinnedScene) {
        const visibilityObserver = new IntersectionObserver(([entry]) => {
            const canFit = entry.boundingClientRect.height <= (entry.rootBounds?.height ?? Infinity);
            const startThreshold = canFit ? 0.98 : 0.5;
            hasStarted ||= entry.intersectionRatio >= startThreshold;
            visible = hasStarted && entry.intersectionRatio >= 0.2;
            syncPlayback();
        }, { threshold: [0.2, 0.5, 0.98] });
        visibilityObserver.observe(encryptionDemo);
    }
    reducedMotion.addEventListener("change", syncPlayback);
    document.fonts.ready.then(layout);
}

const heroPanel = document.querySelector(".hero");
const heroBackdrop = document.querySelector(".intro-hero-backdrop");
const heroCopy = document.querySelector(".hero-copy");
const heroPhone = document.querySelector(".hero-phone");
const heroWorldGap = document.querySelector(".hero-world-gap");

const storeFeedback = document.querySelector(".app-store-feedback");
if (storeFeedback) {
    document.querySelectorAll("[data-app-store]").forEach((button) => {
        button.addEventListener("click", () => {
            storeFeedback.textContent = `Kall isn’t available on ${button.dataset.appStore} yet.`;
        });
        button.disabled = false;
    });
}

if (heroPanel instanceof HTMLElement && heroBackdrop instanceof HTMLElement) {
    const syncHeroLayout = () => {
        const bounds = heroPanel.getBoundingClientRect();
        const radius = getComputedStyle(heroPanel).borderTopLeftRadius;
        heroBackdrop.style.setProperty("--hero-panel-width", `${bounds.width}px`);
        heroBackdrop.style.setProperty("--hero-panel-height", `${bounds.height}px`);
        heroBackdrop.style.setProperty("--hero-panel-radius", `${radius} ${radius} 0 0`);

        if (heroPhone instanceof HTMLElement && heroWorldGap instanceof HTMLElement) {
            if (heroCopy instanceof HTMLElement) {
                const copyBottom = heroCopy.getBoundingClientRect().bottom - bounds.top;
                heroPhone.style.setProperty("--hero-copy-floor", `${copyBottom + 24}px`);
            }
            const phoneBounds = heroPhone.getBoundingClientRect();
            const phoneOverflow = Math.max(0, phoneBounds.bottom - bounds.bottom);
            heroWorldGap.style.setProperty("--hero-phone-gap", `${phoneOverflow + 24}px`);
        }
    };

    syncHeroLayout();
    const heroLayoutObserver = new ResizeObserver(syncHeroLayout);
    heroLayoutObserver.observe(heroPanel);
    if (heroCopy instanceof HTMLElement) {
        heroLayoutObserver.observe(heroCopy);
    }
    if (heroPhone instanceof HTMLElement) {
        heroLayoutObserver.observe(heroPhone);
    }
}

const globeCanvas = document.querySelector(".world-globe-canvas");
const globeContext = globeCanvas instanceof HTMLCanvasElement ? globeCanvas.getContext("2d") : null;

if (globeCanvas instanceof HTMLCanvasElement && globeContext) {
    const conversations = [
        { city: "Paris", coordinates: [2.35, 48.86], lang: "fr", messages: ["Salut, ça va ?", "Un café demain ?", "On se voit bientôt ?", "Je t’envoie la photo !"] },
        { city: "Buenos Aires", coordinates: [-58.38, -34.6], lang: "es-AR", messages: ["¿Cómo va todo?", "¿Tomamos un mate?", "¡Ya estoy llegando!", "Te mando un audio."] },
        { city: "New York", coordinates: [-74, 40.71], lang: "en", messages: ["Hey, what’s up?", "Coffee after work?", "Just got home!", "Send me that playlist."] },
        { city: "São Paulo", coordinates: [-46.63, -23.55], lang: "pt-BR", messages: ["Bom dia! Tudo bem?", "Bora tomar um café?", "Cheguei!", "Me manda a foto?"] },
        { city: "Mexico City", coordinates: [-99.13, 19.43], lang: "es-MX", messages: ["¿Cómo andas?", "¿Vamos por unos tacos?", "¡Ya voy en camino!", "¿Te marco al rato?"] },
        { city: "Lagos", coordinates: [3.38, 6.52], lang: "en-NG", messages: ["How far?", "You dey around?", "I go call you later.", "I don reach!"] },
        { city: "Cairo", coordinates: [31.24, 30.04], lang: "ar-EG", messages: ["إزيك؟", "وصلت خلاص!", "نتقابل بكرة؟", "هكلمك بعدين."] },
        { city: "Mumbai", coordinates: [72.88, 19.08], lang: "hi", messages: ["कैसे हो?", "चाय पीने चलें?", "मैं पहुँच गया!", "कल बात करें?"] },
        { city: "Bangkok", coordinates: [100.50, 13.76], lang: "th", messages: ["สบายดีไหม?", "เจอกันพรุ่งนี้นะ", "ถึงแล้ว!", "ไปกินข้าวกันไหม?"] },
        { city: "Singapore", coordinates: [103.82, 1.35], lang: "en-SG", messages: ["Lunch later?", "I’m on my way!", "Same place as last time?", "Can call after dinner?"] },
        { city: "Jakarta", coordinates: [106.85, -6.21], lang: "id", messages: ["Apa kabar?", "Ngopi yuk!", "Aku sudah sampai!", "Nanti aku telepon, ya."] },
        { city: "Manila", coordinates: [120.98, 14.60], lang: "fil", messages: ["Kumusta?", "Kape tayo?", "Papunta na ako!", "Tawagan kita mamaya."] },
        { city: "Shanghai", coordinates: [121.47, 31.23], lang: "zh-Hans", messages: ["你到了吗？", "明天见！", "一起喝咖啡吗？", "我在路上。"] },
        { city: "Tokyo", coordinates: [139.69, 35.68], lang: "ja", messages: ["元気？", "あとで電話するね。", "もう着いたよ！", "明日会える？"] },
        { city: "Seoul", coordinates: [126.98, 37.57], lang: "ko", messages: ["잘 지내?", "나 도착했어!", "내일 만날래?", "사진 보내 줄래?"] },
        { city: "Sydney", coordinates: [151.21, -33.87], lang: "en-AU", messages: ["How’s it going?", "Beach tomorrow?", "Just landed!", "Catch you after work?"] },
        { city: "Auckland", coordinates: [174.76, -36.85], lang: "en-NZ", messages: ["Kia ora!", "Coffee this arvo?", "See you by the water.", "Give me a call later."] },
        { city: "Honolulu", coordinates: [-157.86, 21.31], lang: "en-US", messages: ["Aloha!", "Meet at the beach?", "Just got here!", "I’ll send you a photo."] },
    ];
    const worldStage = globeCanvas.closest(".world-stage");
    const messageBubble = worldStage.querySelector(".floating-message");
    const messageCity = messageBubble.querySelector(".floating-message-city");
    const messageText = messageBubble.querySelector(".floating-message-text");
    const messageHistory = new Map();
    const spinSpeed = 0.000063;
    let activeConversation;
    let nextConversationTime = 0;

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
    const pickRandom = (items) => items[Math.floor(Math.random() * items.length)];

    const selectConversation = (project, time) => {
        const duration = 4300 + Math.random() * 1500;
        const turnDuringMessage = reducedMotion.matches ? 0 : spinSpeed * duration;
        const visible = conversations.filter(({ coordinates }) => (
            project(...coordinates).depth > 0.32 && project(...coordinates, turnDuringMessage).depth > 0.22
        ));
        const newCities = visible.filter((conversation) => !messageHistory.has(conversation));
        const next = newCities.length
            ? pickRandom(newCities)
            : [...messageHistory.keys()].find((conversation) => visible.includes(conversation));
        nextConversationTime = time + (next ? duration : 350);
        if (!next) return;

        const message = pickRandom(next.messages.filter((text) => text !== messageHistory.get(next)));
        // Keep the map ordered from the least recently shown city to the most recent.
        messageHistory.delete(next);
        messageHistory.set(next, message);
        activeConversation = next;
        messageCity.textContent = next.city;
        messageText.textContent = message;
        messageText.lang = next.lang;
    };

    const positionMessage = (marker) => {
        const markerX = globeElement.offsetLeft + marker.x;
        const markerY = globeElement.offsetTop + marker.y;
        const bubbleWidth = messageBubble.offsetWidth;
        const tailAnchor = bubbleWidth * (0.8 - 0.6 * marker.x / globeSize);
        const bubbleX = Math.max(0, Math.min(markerX - tailAnchor, worldStage.clientWidth - bubbleWidth));
        const placement = marker.y < globeSize / 2 ? "above" : "below";

        if (messageBubble.dataset.placement !== placement) messageBubble.dataset.placement = placement;
        messageBubble.style.setProperty("--message-x", `${bubbleX}px`);
        messageBubble.style.setProperty("--message-y", `${markerY}px`);
        messageBubble.style.setProperty("--message-tail-x", `${markerX - bubbleX}px`);
    };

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
        const rotation = (reducedMotion.matches ? -0.45 : time * spinSpeed) + manualYaw;
        const pitch = manualPitch;
        const project = (longitude, latitude, extraYaw = 0) => {
            const lat = latitude * Math.PI / 180;
            const lon = longitude * Math.PI / 180 + rotation + extraYaw;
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

        globeSize = size;
        let marker = activeConversation && project(...activeConversation.coordinates);
        const markerVisible = marker && marker.depth > 0.12;
        if (activeConversation && !markerVisible) {
            activeConversation = undefined;
            nextConversationTime = time;
        }
        if ((!markerVisible || !reducedMotion.matches) && time >= nextConversationTime) {
            selectConversation(project, time);
            marker = activeConversation && project(...activeConversation.coordinates);
        }

        const showMessage = Boolean(marker && marker.depth > 0.12);
        messageBubble.hidden = !showMessage;
        if (showMessage) {
            positionMessage(marker);
            globeContext.globalAlpha = 1;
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
    const globeResizeObserver = new ResizeObserver(() => drawGlobe(lastGlobeDraw));
    globeResizeObserver.observe(globeCanvas);
    globeResizeObserver.observe(worldStage);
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
            nextConversationTime = 0;
            drawGlobe();
        } else {
            startGlobe();
        }
    });
    startGlobe();
}
