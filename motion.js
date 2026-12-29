"use strict";
// How words arrive on the page, after the RAHEEM window has opened (script.ts):
// the lines of a headline come up from behind an edge (data-rise), and set text
// with links or marks in it is uncovered whole (data-uncover). Each happens
// once. Boxes of work (data-arrive) come up a little and in, one after another,
// the same way the homepage's do (home-layouts.ts). Inside a case study nothing
// waits: the pictures are simply there.
{
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    // Split a headline into the lines it's set in, raise them one after another,
    // then put the original back so it can rewrap freely.
    const rise = (heading) => {
        const original = heading.innerHTML;
        const text = heading.innerText.replace(/\s+/g, " ").trim();
        const pieces = original.split(/<br\s*\/?>/i).map((piece) => piece.replace(/\s+/g, " ").trim());
        if (pieces.some((piece) => piece.includes("<"))) {
            heading.classList.add("is-risen");
            return;
        }
        heading.innerHTML = pieces
            .map((piece) => piece.split(" ").map((word) => `<span class="rise-word">${word}</span>`).join(" "))
            .join("<br />");
        const lines = [];
        let top = Number.NEGATIVE_INFINITY;
        heading.querySelectorAll(".rise-word").forEach((word) => {
            if (Math.abs(word.offsetTop - top) > 4)
                lines.push([]);
            top = word.offsetTop;
            lines[lines.length - 1].push(word.innerHTML);
        });
        heading.setAttribute("aria-label", text);
        heading.innerHTML = lines
            .map((words, index) => `<span class="rise-line" style="--line: ${index}" aria-hidden="true"><span>${words.join(" ")}</span></span>`)
            .join("");
        heading.classList.add("is-rising");
        window.setTimeout(() => {
            heading.innerHTML = original;
            heading.removeAttribute("aria-label");
            heading.classList.remove("is-rising");
            heading.classList.add("is-risen");
        }, 1150 + lines.length * 90);
    };
    const uncover = (item) => {
        item.classList.add("is-uncovered");
        // Then it's free of the mask, for whatever hangs over its edges.
        window.setTimeout(() => item.classList.add("is-settled"), 1100);
    };
    // Boxes arriving together follow one another.
    const come = (item, order) => {
        item.style.setProperty("--after", String(order));
        item.classList.add("is-here");
        // Then it's an ordinary box again, with its own transitions.
        window.setTimeout(() => item.removeAttribute("data-arrive"), 850 + order * 70);
    };
    let waiting = [];
    let frame = 0;
    const check = () => {
        frame = 0;
        if (document.body.classList.contains("is-loader-active"))
            return;
        const edge = window.innerHeight * 0.92;
        let order = 0;
        waiting = waiting.filter((item) => {
            const box = item.getBoundingClientRect();
            // Hidden, or still to come. Anything already passed is shown too, so
            // scrolling back up never finds a gap.
            if (!box.width || box.top > edge)
                return true;
            if (item.hasAttribute("data-arrive")) {
                // Whatever was scrolled straight past doesn't hold up what's in view.
                come(item, box.bottom < 0 ? 0 : order);
                if (box.bottom >= 0)
                    order += 1;
            }
            else if (item.hasAttribute("data-rise"))
                rise(item);
            else
                uncover(item);
            return false;
        });
    };
    const checkSoon = () => {
        if (!frame)
            frame = requestAnimationFrame(check);
    };
    const watch = (selector) => {
        if (still.matches) {
            root.classList.remove("has-motion");
            return;
        }
        const known = new Set(waiting);
        document.querySelectorAll(selector).forEach((item) => {
            if (!known.has(item))
                waiting.push(item);
        });
        checkSoon();
    };
    window.addEventListener("scroll", checkSoon, { passive: true });
    window.addEventListener("resize", checkSoon);
    document.addEventListener("hero:reveal", checkSoon);
    // A filter or a change of view brings in boxes without any scrolling.
    document.addEventListener("work:changed", checkSoon);
    // Boxes come straight away. Words wait for their font, to break where they
    // will stay.
    watch("[data-arrive]");
    const watchWords = () => watch("[data-rise], [data-uncover]");
    document.fonts.ready.then(watchWords, watchWords);
    // The sheet in <head> gives up on its own unless this has run.
    root.dataset.motion = "ready";
}
