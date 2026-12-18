"use strict";
// "What I shape", being chosen from the options below with ?shape=<option>
// (List is the default). The list in the page is the data for all of them:
// each item is something I make, its chapter, its link and its frame.
//   list      — after a studio's "What we do": a short statement beside one
//               long list set large and grey. The item nearest the middle of
//               the screen turns ink as the page scrolls, pointing at one
//               takes over, and its frame shows at the foot of the left column.
//   wheel     — the list on a turning drum: scrolling rolls it, the item at
//               the front is ink, with its chapter on the left; its frame
//               turns on a second, larger drum on the right, in step.
const shapeOptions = ["list", "wheel"];
const shapeOptionAsked = new URLSearchParams(window.location.search).get("shape");
const shapeOption = shapeOptions.find((option) => option === shapeOptionAsked) ?? "list";
const shapeChapterNames = { "01": "Identity", "02": "Digital & motion", "03": "Campaigns" };
const shapeStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const shapeRoot = document.querySelector("[data-shape]");
const shapeList = document.querySelector(".shape-list");
const shapeItems = (list) => {
    const images = [...list.querySelectorAll(".shape-list__window img")];
    return [...list.querySelectorAll(".shape-list__items li")].map((item, n) => {
        const link = item.querySelector("a");
        return {
            name: link?.textContent?.trim() ?? "",
            href: link?.getAttribute("href") ?? "work.html",
            chapter: item.dataset.chapter ?? "01",
            src: images[n]?.getAttribute("src") ?? "",
            number: images[n]?.dataset.number ?? "",
            caption: images[n]?.dataset.caption ?? "",
        };
    });
};
// Runs fn on the next frame after each scroll, once per frame.
const onShapeScroll = (fn) => {
    let frame = 0;
    window.addEventListener("scroll", () => {
        if (!frame)
            frame = requestAnimationFrame(() => {
                frame = 0;
                fn();
            });
    }, { passive: true });
    fn();
};
/* List -------------------------------------------------------------------- */
const mountShapeList = (list) => {
    const items = [...list.querySelectorAll(".shape-list__items li")];
    const images = [...list.querySelectorAll(".shape-list__window img")];
    const caption = list.querySelector(".shape-list__caption");
    let active = 0;
    let pointing = false;
    const focus = (n) => {
        if (n === active)
            return;
        active = n;
        items.forEach((item, m) => item.classList.toggle("is-active", m === n));
        images.forEach((image, m) => image.classList.toggle("is-shown", m === n));
        const image = images[n];
        if (caption && image)
            caption.innerHTML = `<span>${image.dataset.number ?? ""}</span> ${image.dataset.caption ?? ""}`;
    };
    // Pointing at an item takes the focus.
    items.forEach((item, n) => {
        item.addEventListener("pointerenter", () => {
            pointing = true;
            focus(n);
        });
    });
    list.querySelector(".shape-list__items")?.addEventListener("pointerleave", () => {
        pointing = false;
    });
    // Otherwise the focus walks down the list with the page: whichever item is
    // nearest the middle of the screen.
    onShapeScroll(() => {
        if (pointing)
            return;
        const middle = window.innerHeight * 0.5;
        let nearest = 0;
        let distance = Infinity;
        items.forEach((item, n) => {
            const box = item.getBoundingClientRect();
            const gap = Math.abs(box.top + box.height / 2 - middle);
            if (gap < distance) {
                distance = gap;
                nearest = n;
            }
        });
        focus(nearest);
    });
};
/* Wheel ------------------------------------------------------------------- */
const mountShapeWheel = (root, items) => {
    const view = document.createElement("div");
    view.className = "shape-option shape-wheel";
    view.style.setProperty("--count", String(items.length));
    view.innerHTML = `
    <div class="shape-wheel__stage">
      <div class="shape-wheel__side">
        <p class="shape-option__label">/ What I shape</p>
        <p class="shape-wheel__chapter"><span>${items[0].chapter}</span> <span class="shape-wheel__name">${shapeChapterNames[items[0].chapter]}</span></p>
      </div>
      <ul class="shape-wheel__drum">
        ${items.map((item, n) => `<li><a href="${item.href}" data-n="${n}">${item.name}</a></li>`).join("")}
      </ul>
      <div class="shape-wheel__reel" aria-hidden="true">
        ${items.map((item) => `<span class="shape-wheel__card"><img src="${item.src}" alt="" loading="lazy" decoding="async" /></span>`).join("")}
      </div>
    </div>`;
    root.append(view);
    const rows = [...view.querySelectorAll(".shape-wheel__drum li")];
    const cards = [...view.querySelectorAll(".shape-wheel__card")];
    const chapterNumber = view.querySelector(".shape-wheel__chapter span");
    const chapterName = view.querySelector(".shape-wheel__name");
    const step = 17; // degrees between items on the drum
    // The frames sit edge to edge on their own drum, so the ones before and
    // after lean away above and below.
    let cardRadius = 0;
    let cardStep = 0;
    const measure = () => {
        const height = cards[0].offsetHeight;
        cardRadius = height * 0.9;
        cardStep = (2 * Math.atan(height / 2 / cardRadius) * 180) / Math.PI + 3;
    };
    measure();
    window.addEventListener("resize", () => {
        measure();
        if (!frame)
            frame = requestAnimationFrame(draw);
    });
    let target = 0;
    let turn = 0;
    let front = -1;
    let frame = 0;
    const draw = () => {
        turn += (target - turn) * (shapeStill ? 1 : 0.09);
        rows.forEach((row, n) => {
            const angle = (n - turn) * step;
            const hidden = Math.abs(angle) > 85;
            row.style.visibility = hidden ? "hidden" : "visible";
            if (hidden)
                return;
            row.style.transform = `rotateX(${(-angle).toFixed(2)}deg) translateZ(var(--radius))`;
            row.style.opacity = Math.max(0.08, 1 - Math.abs(angle) / 80).toFixed(3);
        });
        cards.forEach((card, n) => {
            const angle = (n - turn) * cardStep;
            const hidden = Math.abs(angle) > 92;
            card.style.visibility = hidden ? "hidden" : "visible";
            if (hidden)
                return;
            card.style.transform = `rotateX(${(-angle).toFixed(2)}deg) translateZ(${cardRadius.toFixed(1)}px)`;
            card.style.opacity = Math.max(0, 1 - Math.abs(angle) / 120).toFixed(3);
        });
        const nearest = Math.round(turn);
        if (nearest !== front) {
            front = nearest;
            rows.forEach((row, n) => row.classList.toggle("is-front", n === nearest));
            chapterNumber.textContent = items[nearest].chapter;
            chapterName.textContent = shapeChapterNames[items[nearest].chapter];
        }
        frame = Math.abs(target - turn) > 0.001 ? requestAnimationFrame(draw) : 0;
    };
    // The page's scroll through the section turns the drum.
    onShapeScroll(() => {
        const box = view.getBoundingClientRect();
        const travel = Math.max(1, box.height - window.innerHeight);
        // It settles on whole items, so a frame always faces front.
        target = Math.round(Math.min(1, Math.max(0, -box.top / travel)) * (items.length - 1));
        if (!frame)
            frame = requestAnimationFrame(draw);
    });
};
/* Choosing ---------------------------------------------------------------- */
if (shapeRoot && shapeList) {
    shapeRoot.dataset.option = shapeOption;
    if (shapeOption === "wheel")
        mountShapeWheel(shapeRoot, shapeItems(shapeList));
    else
        mountShapeList(shapeList);
    // Temporary picker for comparing them, shown while the section is in view.
    const picker = document.createElement("div");
    picker.className = "shape-picker";
    picker.setAttribute("role", "group");
    picker.setAttribute("aria-label", "What I shape layout");
    picker.innerHTML = shapeOptions
        .map((option) => `<button type="button" data-option="${option}" aria-pressed="${shapeOption === option}">${option.charAt(0).toUpperCase() + option.slice(1)}</button>`)
        .join("");
    document.body.append(picker);
    picker.addEventListener("click", (event) => {
        const option = event.target.closest("button")?.dataset.option;
        if (!option)
            return;
        const url = new URL(window.location.href);
        url.searchParams.set("shape", option);
        url.hash = "what-i-shape";
        window.location.href = url.toString();
    });
    new IntersectionObserver(([entry]) => {
        picker.classList.toggle("is-shown", entry.isIntersecting);
    }).observe(shapeRoot);
}
