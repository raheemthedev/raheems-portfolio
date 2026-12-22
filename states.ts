// How every link and button on the site answers being focused, pressed and
// (for the email) clicked. Loaded on every page; looks live in states.css.

const statesStill = window.matchMedia("(prefers-reduced-motion: reduce)");
const statesSoft = "cubic-bezier(0.16, 1, 0.3, 1)";

/* Focus frame -------------------------------------------------------------- */

// Moving by keyboard, whatever is in focus is framed the way the page is:
// a thin line with Ra, he, e and m at its corners. There is one frame, and it
// glides from thing to thing. The plain outlines underneath stay as a
// fallback for when this doesn't run.

const focusFrame = document.createElement("div");
focusFrame.className = "focus-frame";
focusFrame.setAttribute("aria-hidden", "true");
focusFrame.innerHTML = "<i>Ra</i><i>he</i><i>e</i><i>m</i>";

interface FrameBox { x: number; y: number; width: number; height: number; radius: number }

const focusFrameGap = 6;
// The menu and "Ra" keep their underline inside the frame.
const focusFrameWide = 12;
const focusFrameTime = 420;
// Words stacked close together, where the letters would land on a neighbour.
const frameCrowded = ".tools-sentence__name, .shape-list__items a, .case-chapters a, .portfolio-footer__socials a, .intro-desk__add, .home-row__strip";
let framed: HTMLElement | null = null;
let frameFrom: FrameBox | null = null;
let frameNow: FrameBox | null = null;
let frameStart = 0;
let frameTick = 0;

// The homepage's strip takes focus as a whole; the open image stands for it.
const frameTarget = (element: HTMLElement) =>
  element.matches(".home-row__strip")
    ? element.querySelector<HTMLElement>(".is-open .home-row__media") ?? element
    : element;

const frameBox = (element: HTMLElement, extra = 0): FrameBox => {
  const gap = (element.matches(".site-nav a, .corner-mark--home") ? focusFrameWide : focusFrameGap) + extra;
  const target = frameTarget(element);
  const box = target.getBoundingClientRect();
  const styles = getComputedStyle(target);
  const radius = Number.parseFloat(styles.borderTopLeftRadius) || 0;
  // Words inside a sentence are framed to their own line, so the frame never
  // cuts through the lines above and below.
  const line = Number.parseFloat(styles.lineHeight) || 0;
  const isInLine = target.matches(".tools-sentence__name") && box.height < line * 1.6;
  const rise = isInLine ? (line - box.height) / 2 + extra : gap;
  const height = box.height + rise * 2;
  return {
    x: box.left - gap,
    y: box.top - rise,
    width: box.width + gap * 2,
    height,
    radius: radius ? Math.min(radius + gap, height / 2) : 0,
  };
};

const drawFrame = (time: number) => {
  frameTick = 0;
  if (!framed || !framed.isConnected) {
    leaveFrame();
    return;
  }
  const to = frameBox(framed);
  const progress = statesStill.matches ? 1 : Math.min((time - frameStart) / focusFrameTime, 1);
  const eased = 1 - Math.pow(1 - Math.max(progress, 0), 4);
  const from = frameFrom ?? to;
  const mix = (key: keyof FrameBox) => from[key] + (to[key] - from[key]) * eased;
  frameNow = { x: mix("x"), y: mix("y"), width: mix("width"), height: mix("height"), radius: mix("radius") };
  focusFrame.style.transform = `translate3d(${frameNow.x.toFixed(1)}px, ${frameNow.y.toFixed(1)}px, 0)`;
  focusFrame.style.width = `${frameNow.width.toFixed(1)}px`;
  focusFrame.style.height = `${frameNow.height.toFixed(1)}px`;
  focusFrame.style.borderRadius = `${frameNow.radius.toFixed(1)}px`;
  // Too small for its letters, or close to other words: the line alone.
  focusFrame.classList.toggle("is-bare", to.width < 44 || framed.matches(frameCrowded));
  // It keeps following: things in focus scroll, widen and lift.
  frameTick = requestAnimationFrame(drawFrame);
};

function leaveFrame() {
  framed = null;
  frameNow = null;
  focusFrame.classList.remove("is-shown");
  if (frameTick) cancelAnimationFrame(frameTick);
  frameTick = 0;
}

// Writing has a caret already.
const isWriting = (element: Element) => element.matches("input, textarea, select, [contenteditable='true']");

document.addEventListener("focusin", (event) => {
  const element = event.target;
  if (!(element instanceof HTMLElement) || isWriting(element) || !element.matches(":focus-visible")) {
    leaveFrame();
    return;
  }
  // The first time it settles in from just outside; after that it travels.
  frameFrom = frameNow ?? frameBox(element, 12);
  frameStart = performance.now();
  framed = element;
  focusFrame.classList.add("is-shown");
  if (!frameTick) frameTick = requestAnimationFrame(drawFrame);
});
document.addEventListener("focusout", (event) => {
  if (!event.relatedTarget) leaveFrame();
});
document.addEventListener("pointerdown", leaveFrame);

if (!window.matchMedia("(forced-colors: active)").matches) {
  document.body.append(focusFrame);
  document.documentElement.classList.add("has-focus-frame");
}

/* Press -------------------------------------------------------------------- */

// Everything gives by the same few pixels when it's pressed, whether it's a
// pill or a whole project; plain words fade instead. It runs as an animation
// on its own properties, so nothing's hover styles are disturbed.

const pressable = "a[href], button, summary, [role='button']";
// These are dragged as well as clicked, and have their own answer.
const pressExempt = ".home-row__strip, .project-track, .hero-alt, .hero-toggle";
let pressed: { element: HTMLElement; frames: Keyframe } | null = null;

const pressFrames = (element: HTMLElement): Keyframe => {
  const styles = getComputedStyle(element);
  const isWords = element.matches("a, [role='button'], summary") &&
    !element.querySelector("img, .kayak-btn__bg, [data-number], .pg-tile__media") &&
    styles.backgroundColor === "rgba(0, 0, 0, 0)" &&
    styles.borderTopLeftRadius === "0px";
  return isWords
    ? { opacity: "0.5" }
    : { scale: String(1 - Math.min(0.045, 6 / Math.max(element.offsetWidth, 1))) };
};

const press = (element: HTMLElement) => {
  if (pressed || element.closest(pressExempt) || element.matches(":disabled")) return;
  const frames = pressFrames(element);
  pressed = { element, frames };
  element.animate([frames], { duration: 90, easing: "ease-out", fill: "forwards", id: "press" });
};

const release = () => {
  if (!pressed) return;
  const { element, frames } = pressed;
  pressed = null;
  element.getAnimations().filter((animation) => animation.id === "press").forEach((animation) => animation.cancel());
  element.animate([frames, {}], { duration: statesStill.matches ? 0 : 520, easing: statesSoft });
};

document.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !(event.target instanceof Element)) return;
  const element = event.target.closest<HTMLElement>(pressable);
  if (element) press(element);
});
["pointerup", "pointercancel", "dragstart", "blur"].forEach((type) => window.addEventListener(type, release));
document.addEventListener("keydown", (event) => {
  if (event.repeat || !(event.target instanceof HTMLElement) || !event.target.matches(pressable)) return;
  if (event.key === "Enter" || (event.key === " " && !event.target.matches("a"))) press(event.target);
});
document.addEventListener("keyup", release);
// Coming back to a page from the browser's history finds nothing held down.
window.addEventListener("pageshow", release);

/* Email -------------------------------------------------------------------- */

// Not everyone has a mail app set up, so an email link also copies the
// address, and says so where the finger is.

const emailNews = document.createElement("p");
emailNews.className = "visually-hidden";
emailNews.setAttribute("role", "status");
document.body.append(emailNews);

const emailTimers = new WeakMap<HTMLElement, () => void>();

const sayCopied = (link: HTMLElement) => {
  if (emailTimers.has(link)) return;
  const label = link.querySelector<HTMLElement>(".kayak-btn__text") ?? link;
  const before = label.innerHTML;
  const isShort = (label.textContent ?? "").trim().length < 8;
  // Hold the width, so nothing beside it moves.
  const width = link.style.minWidth;
  link.style.minWidth = `${link.getBoundingClientRect().width}px`;
  const swap = (html: string) => {
    label.innerHTML = html;
    if (!statesStill.matches) {
      label.animate([{ opacity: 0, translate: "0 0.5em" }, {}], { duration: 420, easing: statesSoft });
    }
  };
  swap(isShort ? "Copied" : "Address copied");
  emailNews.textContent = "Email address copied";
  const restore = () => {
    emailTimers.delete(link);
    swap(before);
    link.style.minWidth = width;
    emailNews.textContent = "";
  };
  emailTimers.set(link, restore);
  window.setTimeout(restore, 2200);
};

document.addEventListener("click", (event) => {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="mailto:"]') : null;
  if (!link) return;
  const address = decodeURIComponent(link.getAttribute("href")!.slice("mailto:".length).split("?")[0]);
  navigator.clipboard?.writeText(address).then(() => sayCopied(link)).catch(() => undefined);
});
