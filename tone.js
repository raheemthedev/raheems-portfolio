"use strict";
// The menu and the corner letters read what's beneath them. Each one is either
// ink or paper, whichever stands out against the page or picture at that spot.
// A corner letter steps aside while a line of text passes under it, and so does
// a menu link when neither colour could be read over that text.
// Anything else that floats over the page can join in with class="toned".
// On tablets and phones, where text runs the full width, the menu's strip takes
// the page's own colour instead, and text slips away under it (screens.css).
// How light the page is at a point, from 0 to 1.
const toneCanvas = document.createElement("canvas");
const toneGrid = 24;
toneCanvas.width = toneCanvas.height = toneGrid;
const toneGrids = new WeakMap();
const toneLight = (red, green, blue) => (red * 0.2126 + green * 0.7152 + blue * 0.0722) / 255;
// A picture boiled down to a small grid of light and dark, once per picture.
const toneOfImage = (image) => {
    const source = image.currentSrc || image.src;
    const known = toneGrids.get(image);
    if (known?.source === source)
        return known.light;
    if (!image.complete || !image.naturalWidth)
        return null;
    const context = toneCanvas.getContext("2d", { willReadFrequently: true });
    if (!context)
        return null;
    try {
        context.clearRect(0, 0, toneGrid, toneGrid);
        context.drawImage(image, 0, 0, toneGrid, toneGrid);
        const { data } = context.getImageData(0, 0, toneGrid, toneGrid);
        const light = new Float32Array(toneGrid * toneGrid);
        light.forEach((_, index) => {
            light[index] = data[index * 4 + 3] < 128 ? -1 : toneLight(data[index * 4], data[index * 4 + 1], data[index * 4 + 2]);
        });
        toneGrids.set(image, { source, light });
        return light;
    }
    catch {
        return null;
    }
};
const toneInImage = (image, x, y) => {
    const light = toneOfImage(image);
    if (!light)
        return null;
    const box = image.getBoundingClientRect();
    const fit = getComputedStyle(image).objectFit;
    // Where the picture really sits in its box once it's been cropped to fit.
    const scale = fit === "cover"
        ? Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight)
        : fit === "contain"
            ? Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight)
            : 0;
    const width = scale ? image.naturalWidth * scale : box.width;
    const height = scale ? image.naturalHeight * scale : box.height;
    const across = (x - box.left - (box.width - width) / 2) / width;
    const down = (y - box.top - (box.height - height) / 2) / height;
    if (across < 0 || across > 1 || down < 0 || down > 1)
        return null;
    const value = light[Math.min(toneGrid - 1, Math.floor(down * toneGrid)) * toneGrid + Math.min(toneGrid - 1, Math.floor(across * toneGrid))];
    return value < 0 ? null : value;
};
const toneFloating = ".corner-mark, .site-header, .site-header *, .toned, .toned *, .focus-frame, .focus-frame *, .corner-cue, .corner-guide, .corner-greeting, .site-loader, .site-loader *";
const toneStack = (x, y) => document.elementsFromPoint(x, y).filter((element) => !element.matches(toneFloating));
// Only as far down as the first thing that hides what's behind it.
const toneInSight = (x, y) => {
    const stack = toneStack(x, y);
    const cover = stack.findIndex((element) => {
        if (element instanceof HTMLImageElement)
            return Number(getComputedStyle(element).opacity) > 0.95;
        const channels = getComputedStyle(element).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
        return channels.length >= 3 && (channels[3] ?? 1) > 0.95;
    });
    return cover < 0 ? stack : stack.slice(0, cover + 1);
};
const toneAt = (x, y) => {
    for (const element of toneStack(x, y)) {
        // Something drawn on a canvas can say where it is: "x y radius light".
        if (element instanceof HTMLElement && element.dataset.disc) {
            const [discX, discY, radius, light] = element.dataset.disc.split(" ").map(Number);
            if (Math.hypot(x - discX, y - discY) < radius)
                return light;
        }
        const styles = getComputedStyle(element);
        if (Number(styles.opacity) < 0.5 || styles.visibility === "hidden")
            continue;
        // Pictures that let the cursor through aren't in the stack themselves, so
        // each box is asked for its own, topmost first.
        const pictures = element instanceof HTMLImageElement
            ? [element]
            : [...element.children].filter((child) => child instanceof HTMLImageElement).reverse();
        for (const picture of pictures) {
            if (picture !== element && Number(getComputedStyle(picture).opacity) < 0.5)
                continue;
            const light = toneInImage(picture, x, y);
            if (light !== null)
                return light;
        }
        const channels = styles.backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
        if (channels.length >= 3 && (channels[3] ?? 1) > 0.5)
            return toneLight(channels[0], channels[1], channels[2]);
    }
    return 1;
};
// The page's colour at a point and what it belongs to, or nothing if there's a
// picture there.
const toneGround = (x, y) => {
    for (const element of toneStack(x, y)) {
        if (element.matches("img, video, canvas") || element.querySelector(":scope > :is(img, video, canvas)"))
            return null;
        const styles = getComputedStyle(element);
        if (styles.backgroundImage !== "none")
            return null;
        const channels = styles.backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
        if (channels.length >= 3 && (channels[3] ?? 1) > 0.95)
            return { colour: styles.backgroundColor, element };
    }
    return null;
};
// How far apart two lights are, as WCAG counts it (1 is the same, 21 the most).
const toneApart = (one, two) => {
    // Close enough to linear light for choosing between two inks.
    const [high, low] = [Math.max(one, two) ** 2.2, Math.min(one, two) ** 2.2];
    return (high + 0.05) / (low + 0.05);
};
{
    const letters = [...document.querySelectorAll(".corner-mark")];
    const toned = () => [...letters, ...document.querySelectorAll(".site-nav a, .toned")];
    // The lines of text running under this box, and how light each text is.
    const textUnder = (box, room) => {
        const top = box.top - room;
        const bottom = box.bottom + room;
        // Close enough together that no line of text slips between two of them.
        const steps = Math.ceil((bottom - top) / 8);
        const rows = Array.from({ length: steps + 1 }, (_, step) => top + ((bottom - top) * step) / steps);
        const stack = new Set(rows.flatMap((y) => [box.left, box.left + box.width / 2, box.right].flatMap((x) => toneInSight(x, y))));
        return [...stack].flatMap((element) => {
            const lines = [...element.childNodes].flatMap((node) => {
                if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim())
                    return [];
                const range = document.createRange();
                range.selectNodeContents(node);
                return [...range.getClientRects()].filter((line) => line.left < box.right + 4 && line.right > box.left - 4 && line.top < bottom && line.bottom > top);
            });
            if (!lines.length)
                return [];
            const channels = getComputedStyle(element).color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
            return [{ light: toneLight(channels[0], channels[1], channels[2]), lines }];
        });
    };
    // What a letter or link has to make way for. Once aside, it stays there in the
    // gap between two lines, but not for text that only sits nearby, like the
    // title that rests just under "Ra" in a case study.
    const textInTheWay = (box, isAside) => {
        const near = textUnder(box, isAside ? 26 : 2);
        const lines = near.flatMap((text) => text.lines);
        const isTouched = lines.some((line) => line.top < box.bottom + 2 && line.bottom > box.top - 2);
        const isBetween = lines.some((line) => line.bottom <= box.top) && lines.some((line) => line.top >= box.bottom);
        return isTouched || isBetween ? near.map((text) => text.light) : [];
    };
    // Out of its corner, a letter is in play (corner-marks.ts) and stays in sight.
    const isRolling = (letter) => {
        const { transform } = getComputedStyle(letter);
        if (transform === "none")
            return false;
        const { e, f } = new DOMMatrixReadOnly(transform);
        return Math.hypot(e, f) > 3;
    };
    const ink = 8 / 255;
    const paper = 244 / 255;
    const header = document.querySelector(".site-header");
    const compact = window.matchMedia("(max-width: 1000px)");
    // The strip behind the menu is on while everything beneath it is one flat
    // colour, where it can't be seen itself: only text going under it is. It's
    // also on while text passes, and while the links lie across two things at
    // once. On one picture, they need no help.
    const groundHeader = (links) => {
        if (!header || !compact.matches) {
            header?.classList.remove("is-grounded");
            return false;
        }
        const grounds = [2, 28, 50].flatMap((y) => [0.04, 0.28, 0.5, 0.72, 0.96].map((share) => toneGround(window.innerWidth * share, y)));
        const isFlat = grounds.every((here) => here !== null && here.colour === grounds[0]?.colour);
        const room = header.classList.contains("is-grounded") ? 20 : 4;
        const boxes = links.map((link) => link.getBoundingClientRect());
        const under = new Set(boxes.flatMap((box) => [box.left, box.left + box.width / 2, box.right].map((x) => toneGround(x, box.top + box.height / 2)?.colour ?? "picture")));
        const isOn = isFlat ||
            under.size > 1 ||
            boxes.some((box) => textUnder(box, room).length > 0);
        // The page itself rather than a card lying on it: the widest of them.
        const widest = grounds
            .flatMap((here) => (here ? [{ colour: here.colour, box: here.element.getBoundingClientRect() }] : []))
            .sort((one, two) => two.box.width - one.box.width)[0];
        if (!isOn || !widest) {
            header.classList.remove("is-grounded");
            return false;
        }
        // No wider than the panel it matches.
        header.style.setProperty("--ground", widest.colour);
        header.style.setProperty("--ground-left", `${Math.max(widest.box.left, 0)}px`);
        header.style.setProperty("--ground-right", `${Math.max(document.documentElement.clientWidth - widest.box.right, 0)}px`);
        header.classList.add("is-grounded");
        return true;
    };
    const read = () => {
        const links = [...document.querySelectorAll(".site-nav a")];
        const isGrounded = groundHeader(links);
        const strip = isGrounded ? header?.style.getPropertyValue("--ground").match(/[\d.]+/g)?.map(Number) : undefined;
        toned().forEach((item) => {
            const box = item.getBoundingClientRect();
            if (!box.width || box.right < 0 || box.left > window.innerWidth || box.bottom < 0 || box.top > window.innerHeight)
                return;
            const middle = box.top + box.height / 2;
            const points = [0.12, 0.5, 0.88].map((share) => box.left + box.width * share);
            const ground = strip && box.bottom < 64
                ? toneLight(strip[0], strip[1], strip[2])
                : points.reduce((sum, x) => sum + toneAt(x, middle), 0) / points.length;
            const text = isGrounded && box.bottom < 64 ? [] : textInTheWay(box, item.classList.contains("is-aside"));
            const reads = (light) => Math.min(...[ground, ...text].map((under) => toneApart(light, under)));
            const best = Math.max(reads(ink), reads(paper));
            item.dataset.over = (best > 2 ? reads(ink) >= reads(paper) : ground > 0.56) ? "light" : "dark";
            // The menu holds on while it can still be read; the letters are only
            // there for the look of it, so they make way for anything.
            item.classList.toggle("is-aside", letters.includes(item)
                ? !isRolling(item) && (text.length > 0 || toneStack(box.left + box.width / 2, middle).some((under) => under.closest(".kayak-btn, .intro-desk__add")))
                : text.length > 0 && best <= 2);
        });
        // On a small screen the menu keeps together: all of it, or none of it.
        if (compact.matches && links.some((link) => link.classList.contains("is-aside"))) {
            links.forEach((link) => link.classList.add("is-aside"));
        }
    };
    // While the page moves, and a few times a second in case the page changes
    // colour under it or a letter is off playing snooker.
    let due = 0;
    let last = 0;
    const readSoon = () => {
        if (due)
            return;
        due = requestAnimationFrame((now) => {
            due = 0;
            if (now - last < 70) {
                readSoon();
                return;
            }
            last = now;
            read();
        });
    };
    window.addEventListener("scroll", readSoon, { passive: true });
    window.addEventListener("resize", readSoon);
    window.addEventListener("load", readSoon);
    window.setInterval(() => {
        if (!document.hidden)
            readSoon();
    }, 260);
    read();
}
