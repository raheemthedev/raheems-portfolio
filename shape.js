"use strict";
// "What I shape": a short statement beside one long list of what I make, set
// large and grey. The item nearest the middle of the screen turns ink as the
// page scrolls, pointing at one takes over, and its frame shows at the foot
// of the left column.
const shapeList = document.querySelector(".shape-list");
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
        // So does reaching it with the keyboard.
        item.addEventListener("focusin", (event) => {
            if (!event.target.matches(":focus-visible"))
                return;
            pointing = true;
            focus(n);
        });
        item.addEventListener("focusout", () => {
            pointing = false;
        });
    });
    list.querySelector(".shape-list__items")?.addEventListener("pointerleave", () => {
        pointing = false;
    });
    // Otherwise the focus walks down the list with the page: whichever item is
    // nearest the middle of the screen.
    const follow = () => {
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
    };
    let frame = 0;
    window.addEventListener("scroll", () => {
        if (!frame)
            frame = requestAnimationFrame(() => {
                frame = 0;
                follow();
            });
    }, { passive: true });
    follow();
};
if (shapeList)
    mountShapeList(shapeList);
