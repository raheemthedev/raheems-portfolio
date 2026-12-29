"use strict";
// How Flip's case study opens. It is the first thing in the work column, beside
// the same sidebar as every other project, and sized to that column rather than
// the screen. It starts on Flip's blue with one of its coins, drawn live in the
// style of the illustrations so it can be tossed. Scrolling carries that coin
// to the middle of "Own it. Flip it. Go big.", turning it over once per line,
// until it grows to fill the column and its yellow face is the brief.
const flipLines = [["Own", "it."], ["Flip", "it."], ["Go", "big."]];
const flipOpening = (project, subtitle, brief) => {
    const words = (side) => `
    <span class="flip-words flip-words--${side ? "after" : "before"}">${flipLines.map((line) => `<span>${line[side]}</span>`).join("")}</span>`;
    return `
    <div class="flip">
      <div class="flip-act">
        <header class="flip-open">
          <p class="flip-open__line">${subtitle}</p>
          <p class="flip-open__facts"><span>${project.discipline}</span><span>${project.year}</span><span>Design &amp; art direction</span></p>
          <h1>${project.title}</h1>
        </header>
        <div class="flip-stage">
          <p class="flip-stage__lines" aria-hidden="true">${words(0)}${words(1)}</p>
          <canvas class="flip-stage__coin" aria-hidden="true"></canvas>
          <button class="flip-coin" type="button" aria-label="Flip the coin"></button>
          <p class="flip-coin__says" aria-live="polite">Flip the coin</p>
        </div>
      </div>
      <section class="flip-brief" id="${brief.id}" data-story-chapter aria-labelledby="${brief.id}-title">
        <p class="flip-brief__label">/ ${brief.label}</p>
        <h2 id="${brief.id}-title" data-rise>${brief.title}</h2>
        <p class="flip-brief__text">${brief.text}</p>
      </section>
    </div>`;
};
/* The coin ----------------------------------------------------------------- */
const flipInk = {
    face: "#ffd659", recess: "#ffbb05", shade: "#977301", symbol: "#4f3a05",
    bands: ["#ffbb05", "#ffbb05", "#ffdf82", "#ffbb05", "#ffd659"],
};
// Three faces, each on a 100 by 100 square, and the line each one stands for.
const flipFaces = [
    { says: "Go big.", path: "M50 6 80 50 50 65 20 50ZM50 75 80 59 50 95 20 59Z" },
    { says: "Own it.", path: "M20 17H54C78 17 89 31 89 50S78 83 54 83H20V69H29V31H20ZM48 32V68H54C66 68 70 61 70 50S66 32 54 32Z" },
    { says: "Flip it.", path: "M40 6H48V17H54V6H62V18C73 20 79 26 79 35 79 42 75 47 69 49 77 51 82 57 82 66 82 76 74 82 62 83V94H54V83H48V94H40V83H23V70H31V30H23V17H40ZM48 30V43H54C60 43 63 41 63 37 63 32 60 30 54 30ZM48 55V70H55C62 70 65 67 65 63 65 57 62 55 55 55Z" },
];
const flipFaceAt = (turn) => ((Math.round(turn) % 3) + 3) % 3;
const drawFlipCoin = (context, pose, paths) => {
    const { radius } = pose;
    const angle = (pose.turn - Math.round(pose.turn)) * Math.PI;
    const flat = Math.max(Math.cos(angle), 0.0001);
    const half = radius * 0.2 * Math.sin(angle);
    const ellipse = (share, x = 0, y = 0) => {
        context.beginPath();
        context.ellipse(x, y, radius * share, radius * share * flat, 0, 0, Math.PI * 2);
    };
    context.save();
    context.translate(pose.x, pose.y);
    context.rotate(pose.lean);
    // The edge, in the broad stripes of the illustrations.
    if (Math.abs(half) > 0.2) {
        const count = 20;
        const side = Math.sign(half);
        for (let band = 0; band < count / 2; band += 1) {
            const from = (band / count) * Math.PI * 2;
            const to = ((band + 1) / count) * Math.PI * 2 + 0.012;
            context.beginPath();
            for (let step = 0; step <= 6; step += 1) {
                const at = from + ((to - from) * step) / 6;
                context.lineTo(Math.cos(at) * radius, side * Math.sin(at) * radius * flat - half);
            }
            for (let step = 6; step >= 0; step -= 1) {
                const at = from + ((to - from) * step) / 6;
                context.lineTo(Math.cos(at) * radius, side * Math.sin(at) * radius * flat + half);
            }
            context.closePath();
            context.fillStyle = flipInk.bands[band % flipInk.bands.length];
            context.fill();
        }
    }
    // The face: a raised rim, a sunken ring in its own shadow, a raised middle.
    context.translate(0, -half);
    ellipse(1);
    context.fillStyle = flipInk.face;
    context.fill();
    context.save();
    ellipse(0.8);
    context.fillStyle = flipInk.shade;
    context.fill();
    context.clip();
    ellipse(0.8, radius * 0.045, radius * 0.085 * flat);
    context.fillStyle = flipInk.recess;
    context.fill();
    context.restore();
    ellipse(0.5);
    context.fillStyle = flipInk.face;
    context.fill();
    if (pose.symbol > 0.01) {
        const size = (radius * 0.62) / 100;
        context.globalAlpha = pose.symbol;
        context.scale(size, size * flat);
        context.translate(-50, -50);
        context.fillStyle = flipInk.symbol;
        context.fill(paths[flipFaceAt(pose.turn)], "evenodd");
    }
    context.restore();
};
/* Bringing it to life ------------------------------------------------------ */
const mountFlip = (root) => {
    const act = root.querySelector(".flip-act");
    const canvas = root.querySelector(".flip-stage__coin");
    const stage = root.querySelector(".flip-stage");
    const title = root.querySelector(".flip-open h1");
    const facts = root.querySelector(".flip-open__facts");
    const button = root.querySelector(".flip-coin");
    const says = root.querySelector(".flip-coin__says");
    const words = [...root.querySelectorAll(".flip-words")];
    const context = canvas?.getContext("2d");
    if (!act || !canvas || !stage || !button || !says || !context)
        return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const paths = flipFaces.map((face) => new Path2D(face.path));
    const between = (value, from, to) => Math.min(Math.max((value - from) / (to - from), 0), 1);
    const ease = (value) => (value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2);
    const mix = (from, to, amount) => from + (to - from) * amount;
    // How the coin lies when it's at rest: tipped back enough to show its edge.
    const rest = 0.17;
    let width = 0;
    let height = 0;
    // How far down the page it starts, and so how much of it shows at first.
    let head = 0;
    let view = 0;
    // Where the coin can rest on a narrow screen: under the facts, over the name.
    let clear = { top: 0, room: 0 };
    let scroll = 0;
    let target = 0;
    let tipped = 0;
    let tossed = 0;
    let toss = null;
    let frame = 0;
    const measure = () => {
        const box = stage.getBoundingClientRect();
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = box.width;
        height = box.height;
        head = act.getBoundingClientRect().top + window.scrollY;
        view = height - head;
        act.style.setProperty("--flip-head", `${head}px`);
        const top = facts ? facts.offsetTop + facts.offsetHeight : 0;
        clear = { top, room: (title?.offsetTop ?? view) - top };
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    // Scrolled so far, in screens.
    const read = () => {
        target = still.matches ? 0 : Math.max((head - act.getBoundingClientRect().top) / Math.max(height, 1), 0);
    };
    const render = (now) => {
        frame = 0;
        scroll += (target - scroll) * 0.16;
        if (Math.abs(target - scroll) < 0.0006)
            scroll = target;
        const hovered = button.matches(":hover, :focus-visible") && !toss ? 1 : 0;
        tipped += (hovered - tipped) * 0.14;
        if (Math.abs(hovered - tipped) < 0.002)
            tipped = hovered;
        const narrow = width < 760;
        const travel = ease(between(scroll, 0.04, 0.8));
        const second = ease(between(scroll, 1.05, 1.65));
        const third = ease(between(scroll, 1.95, 2.55));
        const grow = between(scroll, 2.72, 3.55);
        const small = narrow ? Math.min(width * 0.25, height * 0.17) : Math.min(width * 0.118, height * 0.22);
        const large = narrow ? Math.max(48, Math.min(width * 0.35, (clear.room - 62) / 2.1)) : Math.min(width * 0.18, view * 0.36);
        const restX = width * (narrow ? 0.56 : 0.72);
        // Centred there with its caption, which sits just below it.
        const restY = narrow ? clear.top + (clear.room - large * 0.16 - 20) / 2 : view * 0.46;
        let lift = 0;
        let spun = 0;
        if (toss) {
            const through = Math.min((now - toss.start) / toss.time, 1);
            if (toss.falling) {
                // Coming in from above, with one small bounce.
                const fall = through < 0.62 ? 1 - (through / 0.62) ** 2 : 0.07 * Math.sin(((through - 0.62) / 0.38) * Math.PI);
                lift = fall * toss.lift;
                spun = -toss.turns * (1 - Math.min(through / 0.62, 1));
            }
            else {
                lift = 4 * through * (1 - through) * toss.lift;
                spun = -toss.turns * (1 - through) ** 1.5;
            }
            if (through >= 1) {
                if (!toss.falling)
                    says.textContent = flipFaces[flipFaceAt(tossed)].says;
                toss = null;
            }
        }
        // It grows until its yellow middle is the whole column.
        const cover = Math.hypot(width, height) / 2 / 0.48;
        const size = mix(large, small, travel);
        const pose = {
            x: mix(restX, width / 2, travel),
            y: mix(restY, height / 2, travel) - lift,
            radius: size * (cover / size) ** (grow ** 1.4),
            turn: (rest + tipped * 0.09) * (1 - between(grow, 0, 0.45)) + travel + second + third + tossed + spun,
            lean: mix(-0.32, -0.16, travel) * (1 - between(grow, 0, 0.45)),
            symbol: 1 - between(grow, 0.12, 0.5),
        };
        context.clearRect(0, 0, width, height);
        drawFlipCoin(context, pose, paths);
        // So the menu knows the yellow is under it (tone.ts).
        if (grow > 0 && grow < 1) {
            const box = stage.getBoundingClientRect();
            stage.dataset.disc = `${box.left + pose.x} ${box.top + pose.y} ${pose.radius} 0.85`;
        }
        else
            delete stage.dataset.disc;
        // The words roll over with the coin.
        const line = ease(between(scroll, 0.5, 0.92)) - 1 + second + third;
        words.forEach((word) => {
            [...word.children].forEach((item, index) => {
                item.style.translate = `0 ${((index - line) * 112).toFixed(2)}%`;
            });
            word.style.setProperty("--coin", `${size.toFixed(1)}px`);
        });
        const isOpen = scroll < 0.12;
        button.style.width = button.style.height = `${(large * 2).toFixed(1)}px`;
        button.style.transform = `translate(${(restX - large).toFixed(1)}px, ${(restY - large).toFixed(1)}px)`;
        says.style.transform = `translate(${restX.toFixed(1)}px, ${(restY + large * 1.16).toFixed(1)}px) translateX(-50%)`;
        button.disabled = !isOpen;
        says.classList.toggle("is-gone", !isOpen);
        stage.classList.toggle("is-page", grow >= 1);
        if (toss || scroll !== target || tipped !== hovered)
            wake();
    };
    const wake = () => {
        if (!frame)
            frame = requestAnimationFrame(render);
    };
    button.addEventListener("click", () => {
        if (toss)
            return;
        // An honest toss: the side it lands on is up to chance.
        const turns = 5 + Math.floor(Math.random() * 3);
        tossed += turns;
        if (still.matches) {
            says.textContent = flipFaces[flipFaceAt(tossed)].says;
        }
        else {
            toss = { start: performance.now(), time: 1050, turns, lift: height * 0.3, falling: false };
        }
        wake();
    });
    ["pointerenter", "pointerleave", "focus", "blur"].forEach((type) => button.addEventListener(type, wake));
    window.addEventListener("scroll", () => {
        read();
        wake();
    }, { passive: true });
    window.addEventListener("resize", () => {
        measure();
        read();
        wake();
    });
    // The chapter list above it on a phone can wrap once its font is in.
    document.fonts.ready.then(() => {
        measure();
        read();
        wake();
    });
    measure();
    read();
    scroll = target;
    if (!still.matches && target < 0.1) {
        toss = { start: performance.now() + 260, time: 1250, turns: 5, lift: height * 1.05, falling: true };
    }
    wake();
};
