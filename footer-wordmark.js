"use strict";
// How the footer's RAHEEM answers the cursor: the letters near it widen while
// the rest narrow and slide aside to make room, the word keeping its width so
// its ends stay put. It glides there and back without overshooting.
// Uses footerWordmarks and footerReducedMotion from navigation.ts.
const footerMeasureCanvas = document.createElement("canvas");
const footerMeasureContext = footerMeasureCanvas.getContext("2d");
footerWordmarks.forEach((wordmark) => {
    const letters = [...wordmark.querySelectorAll("span")];
    // Each letter squashes from the floor of its glyph, not the bottom of its
    // line box.
    const measureGlyphFloors = () => {
        if (!footerMeasureContext)
            return;
        letters.forEach((letter) => {
            const styles = getComputedStyle(letter);
            const lineHeight = Number.parseFloat(styles.lineHeight);
            footerMeasureContext.font = `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize} ${styles.fontFamily}`;
            const metrics = footerMeasureContext.measureText(letter.textContent ?? "");
            const ascent = metrics.fontBoundingBoxAscent || metrics.actualBoundingBoxAscent;
            const descent = metrics.fontBoundingBoxDescent || metrics.actualBoundingBoxDescent;
            const leading = lineHeight - ascent - descent;
            const glyphFloor = leading / 2 + ascent + metrics.actualBoundingBoxDescent;
            letter.style.setProperty("--footer-glyph-floor", `${glyphFloor.toFixed(2)}px`);
        });
    };
    measureGlyphFloors();
    document.fonts.ready.then(measureGlyphFloors).catch(() => undefined);
    window.addEventListener("resize", measureGlyphFloors);
    // Where each letter is and where it's heading.
    const state = letters.map(() => ({ scale: 1, scaleTarget: 1, widen: 1, widenTarget: 1, shift: 0, shiftTarget: 0 }));
    let frame = null;
    // How strongly each letter feels the cursor, falling off over about a letter.
    const influences = (pointX, reach) => {
        const centres = letters.map((letter) => {
            const bounds = letter.getBoundingClientRect();
            return bounds.left + bounds.width / 2;
        });
        const spacing = centres.length > 1 ? (centres[centres.length - 1] - centres[0]) / (centres.length - 1) : wordmark.offsetWidth;
        return centres.map((centre) => Math.exp(-0.5 * Math.pow(Math.abs(pointX - centre) / Math.max(spacing, 1) / reach, 2)));
    };
    const tick = () => {
        frame = null;
        let settled = true;
        // Eased straight to where they're going: no spring, no overshoot.
        const ease = 0.14;
        letters.forEach((letter, index) => {
            const entry = state[index];
            entry.scale += (entry.scaleTarget - entry.scale) * ease;
            entry.widen += (entry.widenTarget - entry.widen) * ease;
            entry.shift += (entry.shiftTarget - entry.shift) * ease;
            if (Math.abs(entry.scaleTarget - entry.scale) + Math.abs(entry.widenTarget - entry.widen) + Math.abs(entry.shiftTarget - entry.shift) * 0.01 > 0.002) {
                settled = false;
            }
            letter.style.transform =
                `translate3d(${entry.shift.toFixed(2)}px, 0, 0) scale(${entry.widen.toFixed(4)}, ${entry.scale.toFixed(4)})`;
        });
        if (!settled)
            request();
    };
    const request = () => {
        if (frame === null)
            frame = requestAnimationFrame(tick);
    };
    // The letter under the cursor, for its notch.
    let sounding = -1;
    wordmark.addEventListener("pointermove", (event) => {
        const reach = influences(event.clientX, 0.7);
        const nearest = reach.indexOf(Math.max(...reach));
        if (nearest !== sounding) {
            sounding = nearest;
            siteSound.notch(nearest);
        }
        if (footerReducedMotion.matches)
            return;
        // Widen near the cursor and narrow the rest by just as much, so the
        // word keeps its overall width and its ends never pass the edges; then
        // shift every letter so none overlap.
        const widths = letters.map((letter) => letter.offsetWidth);
        const wanted = reach.map((influence) => 1 + influence * 1.1);
        const natural = widths.reduce((sum, width) => sum + width, 0);
        const grown = widths.reduce((sum, width, index) => sum + width * wanted[index], 0);
        const fit = natural / Math.max(grown, 1);
        let before = 0;
        state.forEach((entry, index) => {
            entry.widenTarget = wanted[index] * fit;
            entry.scaleTarget = 1 + reach[index] * 0.08;
            const extra = widths[index] * (entry.widenTarget - 1);
            entry.shiftTarget = before + extra / 2;
            before += extra;
        });
        request();
    });
    const settle = () => {
        state.forEach((entry) => {
            entry.scaleTarget = 1;
            entry.widenTarget = 1;
            entry.shiftTarget = 0;
        });
        request();
    };
    wordmark.addEventListener("pointerleave", () => {
        sounding = -1;
        settle();
    });
    footerReducedMotion.addEventListener("change", settle);
});
