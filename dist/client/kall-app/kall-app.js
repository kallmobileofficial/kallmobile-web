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
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const encryptionDemo = document.querySelector(".encryption-demo");

if (encryptionDemo) {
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
    let streamPitch = 0;
    let streamStart = 0;
    let streamTimingRun = 0;
    let streamPathRun = 0;
    let firstWholeGlyph = 0;
    let lastWholeGlyph = 0;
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
            let hideDuringWrap = false;

            if (onSender || onReceiver) {
                const stages = onSender ? senderStages : receiverStages;
                const { index: stage, progress } = onSender ? departure : arrivalStage;
                const slot = stages[stage][index];
                const next = stages[stage + 1]?.[index] ?? slot;
                const changesLine = slot.y !== next.y;
                // Reveal the glyph in its new slot on the next step, without drawing a return path.
                hideDuringWrap = changesLine && progress > 0;
                const column = changesLine ? slot.x : slot.x + (next.x - slot.x) * progress;
                x = column - (onSender ? exitRight - length / 2 : entryLeft + length / 2);
                y = slot.y - (onSender ? exitSlot.y : characters[0].y);
            }

            label.setAttribute("opacity", hideDuringWrap ? 0 : 1);
            label.setAttribute("transform", `translate(${x} ${y})`);
            label.firstElementChild.setAttribute("startOffset", offset);
        }

        const linearOffset = travelTime * speed;
        const progress = Math.max(0, Math.min(1, (linearOffset - streamStart) / streamTimingRun));
        // Ease the whole stream on a single clock so the distance between letters stays fixed.
        const easedProgress = progress + 0.16 * progress * (1 - progress);
        const streamOffset = linearOffset - streamTimingRun * progress + streamPathRun * easedProgress;
        for (const [index, label] of cipherLabels.entries()) {
            const offset = streamOffset - index * streamPitch;
            const isVisible = offset >= firstWholeGlyph && offset <= lastWholeGlyph;
            label.setAttribute("opacity", isVisible ? 1 : 0);
            if (!isVisible) continue;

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

    const syncPlayback = () => {
        cancelAnimationFrame(frame);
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
        const leftEdge = phoneWidth * 0.85;
        const rightEdge = width - leftEdge;
        streamLeft = leftEdge;
        streamGap = rightEdge - leftEdge;
        const bend = (center - leftEdge) * 0.56;
        const lineHeight = Math.min(23, height * 0.072);

        [[0, leftEdge], [rightEdge, width], [leftEdge, rightEdge]].forEach(([start, end], index) => {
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
        streamPitch = streamLength / (cipherLabels.length - 1);
        cipherWidth = Math.min(cipherFontSize * 0.6, streamPitch * 0.82);
        for (const label of cipherLabels) label.setAttribute("textLength", cipherWidth);

        const gap = streamGap;
        const gapX = fraction => leftEdge + gap * fraction;
        const exitY = exitSlot.y;
        const rise = exitY - entryY;
        const dipY = exitY + Math.min(rise * 0.62, gap * 0.16);
        const crestY = entryY - Math.min(rise * 0.5, gap * 0.13);
        const readableOrigin = exitRight - exitSlot.length;
        const readableLimit = entryLeft + exitSlot.length;
        const streamOrigin = Math.min(readableOrigin, leftEdge - cipherWidth);
        const streamLimit = Math.max(readableLimit, rightEdge + cipherWidth);
        streamCurve.setAttribute("d", [
            `M ${streamOrigin} ${exitY} H ${leftEdge}`,
            `C ${gapX(0.15)} ${exitY}, ${gapX(0.23)} ${dipY}, ${gapX(0.36)} ${dipY}`,
            `C ${gapX(0.57)} ${dipY}, ${gapX(0.47)} ${crestY}, ${gapX(0.69)} ${crestY}`,
            `C ${gapX(0.82)} ${crestY}, ${gapX(0.9)} ${entryY}, ${rightEdge} ${entryY}`,
            `H ${streamLimit}`,
        ].join(" "));
        const gapStart = leftEdge - streamOrigin;
        const gapEnd = streamCurve.getTotalLength() - (streamLimit - rightEdge);
        // Switch whole glyphs at the phone edges instead of slicing them with the clip.
        const edgePadding = cipherFontSize * 0.2;
        firstWholeGlyph = gapStart + edgePadding;
        lastWholeGlyph = gapEnd - cipherWidth - edgePadding;
        streamStart = gapStart - cipherWidth;
        const readableGap = exitSlot.curve.getTotalLength() - (leftEdge - readableOrigin) - (readableLimit - rightEdge);
        streamTimingRun = cipherWidth + readableGap + streamLength;
        streamPathRun = gapEnd + streamLength - streamStart;

        cycleDuration = previewDuration + lastDeparture.arrival + arrivalDuration;
        positionText();
        encryptionDemo.classList.add("is-ready");
        syncPlayback();
    };

    const routeObserver = new ResizeObserver(layout);
    routeObserver.observe(encryptionDemo);

    const visibilityObserver = new IntersectionObserver(([entry]) => {
        const canFit = entry.boundingClientRect.height <= (entry.rootBounds?.height ?? Infinity);
        const startThreshold = canFit ? 0.98 : 0.5;
        hasStarted ||= entry.intersectionRatio >= startThreshold;
        visible = hasStarted && entry.intersectionRatio >= 0.2;
        syncPlayback();
    }, { threshold: [0.2, 0.5, 0.98] });
    visibilityObserver.observe(encryptionDemo);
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
