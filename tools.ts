// Tools & plugins on the Work page: things I've built, kept quiet beside the
// work but always to hand. Edit the list below; every layout reads it.
// Being chosen with ?tools=<option> (Cards is the default):
//   cards    — a small row of cards like a plugin shelf: a mark, the name,
//              what kind of thing it is and one line.
//   drawer   — one ruled line, "Tools & plugins (03) +", that opens into the
//              tools when asked for and stays out of the way when not.
//   sentence — a single line of text naming the tools; pointing at a name
//              brings up a small card with what it is.
//   dock     — no section at all: a small dock of marks at the foot of the
//              screen once you're past the top, which opens out into names.

interface WorkTool {
  name: string;
  kind: string;
  about: string;
  href: string;
  mark: "circle" | "square" | "triangle";
}

// Placeholders until the real tools are in.
const workTools: WorkTool[] = [
  { name: "Tool one", kind: "Figma plugin", about: "One line on what it does and who it’s for.", href: "#", mark: "circle" },
  { name: "Tool two", kind: "Web tool", about: "One line on what it does and who it’s for.", href: "#", mark: "square" },
  { name: "Tool three", kind: "Plugin", about: "One line on what it does and who it’s for.", href: "#", mark: "triangle" },
];

type ToolsOption = "cards" | "drawer" | "sentence" | "dock";

const toolsOptions: ToolsOption[] = ["cards", "drawer", "sentence", "dock"];
const toolsAsked = new URLSearchParams(window.location.search).get("tools");
const toolsOption = toolsOptions.find((option) => option === toolsAsked) ?? "cards";
const toolsRoot = document.querySelector<HTMLElement>("[data-tools]");
const toolsCount = String(workTools.length).padStart(2, "0");

const toolMark = (tool: WorkTool) => {
  const shape = {
    circle: '<circle cx="12" cy="12" r="6.5" />',
    square: '<rect x="6" y="6" width="12" height="12" rx="1.5" />',
    triangle: '<path d="M12 5.5 19 18H5z" />',
  }[tool.mark];
  return `<span class="tool-mark" aria-hidden="true"><svg viewBox="0 0 24 24">${shape}</svg></span>`;
};

const toolsJoined = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/* Cards ------------------------------------------------------------------- */

const mountToolsCards = (root: HTMLElement) => {
  root.innerHTML = `
    <div class="tools-cards__head">
      <p class="tools-label">/ Tools &amp; plugins</p>
      <p class="tools-cards__line">Small things I’ve built along the way.</p>
    </div>
    <ul class="tools-cards__list">
      ${workTools.map((tool) => `
        <li>
          <a class="tools-card" href="${tool.href}">
            ${toolMark(tool)}
            <span class="tools-card__arrow" aria-hidden="true">↗</span>
            <span class="tools-card__name">${tool.name}</span>
            <span class="tools-card__kind">${tool.kind}</span>
            <span class="tools-card__about">${tool.about}</span>
          </a>
        </li>`).join("")}
    </ul>`;
};

/* Drawer ------------------------------------------------------------------ */

const mountToolsDrawer = (root: HTMLElement) => {
  root.innerHTML = `
    <button class="tools-drawer__toggle" type="button" aria-expanded="false" aria-controls="tools-drawer">
      <span class="tools-label">/ Tools &amp; plugins <span class="tools-drawer__count">(${toolsCount})</span></span>
      <span class="tools-drawer__hint">Things I’ve built</span>
      <span class="tools-drawer__plus" aria-hidden="true"></span>
    </button>
    <div class="tools-drawer__panel" id="tools-drawer">
      <ul class="tools-drawer__list">
        ${workTools.map((tool) => `
          <li>
            <a class="tools-drawer__tool" href="${tool.href}">
              ${toolMark(tool)}
              <span class="tools-drawer__name">${tool.name} <span aria-hidden="true">↗</span></span>
              <span class="tools-drawer__kind">${tool.kind}</span>
              <span class="tools-drawer__about">${tool.about}</span>
            </a>
          </li>`).join("")}
      </ul>
    </div>`;
  const toggle = root.querySelector<HTMLButtonElement>(".tools-drawer__toggle") as HTMLButtonElement;
  const open = (opening: boolean) => {
    toggle.setAttribute("aria-expanded", String(opening));
    root.classList.toggle("is-open", opening);
  };
  toggle.addEventListener("click", () => open(toggle.getAttribute("aria-expanded") !== "true"));
  // Arriving from the link at the top of the page opens it.
  document.querySelector(".work-tools-link")?.addEventListener("click", () => open(true));
};

/* Sentence ---------------------------------------------------------------- */

const mountToolsSentence = (root: HTMLElement) => {
  const names = workTools.map((tool, n) => `<a class="tools-sentence__name" href="${tool.href}" data-n="${n}">${tool.name}</a>`);
  root.innerHTML = `
    <p class="tools-label">/ Tools &amp; plugins</p>
    <p class="tools-sentence__text">Off the clock, I build small tools for designers: ${toolsJoined(names)}.</p>
    <div class="tools-sentence__card" aria-hidden="true"></div>`;
  const card = root.querySelector<HTMLElement>(".tools-sentence__card") as HTMLElement;
  root.querySelectorAll<HTMLElement>(".tools-sentence__name").forEach((name) => {
    const tool = workTools[Number(name.dataset.n)];
    name.addEventListener("pointerenter", () => {
      card.innerHTML = `${toolMark(tool)}<span class="tools-sentence__kind">${tool.kind}</span><span class="tools-sentence__about">${tool.about}</span>`;
      const box = name.getBoundingClientRect();
      const rootBox = root.getBoundingClientRect();
      card.style.left = `${box.left - rootBox.left}px`;
      card.style.top = `${box.bottom - rootBox.top + 10}px`;
      root.classList.add("is-pointing");
      name.classList.add("is-active");
    });
    name.addEventListener("pointerleave", () => {
      root.classList.remove("is-pointing");
      name.classList.remove("is-active");
    });
  });
};

/* Dock -------------------------------------------------------------------- */

const mountToolsDock = (root: HTMLElement) => {
  root.hidden = true;
  const dock = document.createElement("nav");
  dock.className = "tools-dock";
  dock.setAttribute("aria-label", "Tools and plugins");
  dock.innerHTML = `
    <button class="tools-dock__label" type="button" aria-expanded="false">Tools <span>${toolsCount}</span></button>
    ${workTools.map((tool) => `
      <a class="tools-dock__tool" href="${tool.href}" aria-label="${tool.name}, ${tool.kind}">
        ${toolMark(tool)}
        <span class="tools-dock__name">${tool.name}<span>${tool.kind}</span></span>
      </a>`).join("")}`;
  document.body.append(dock);
  const label = dock.querySelector<HTMLButtonElement>(".tools-dock__label") as HTMLButtonElement;
  label.addEventListener("click", () => {
    const opening = !dock.classList.contains("is-open");
    dock.classList.toggle("is-open", opening);
    label.setAttribute("aria-expanded", String(opening));
  });
  // It comes in once you're past the top of the page, and steps aside for
  // the footer.
  const footer = document.querySelector<HTMLElement>(".portfolio-footer");
  let pastTop = false;
  let atFooter = false;
  const show = () => dock.classList.toggle("is-shown", pastTop && !atFooter);
  const hero = document.querySelector<HTMLElement>(".work-hero");
  if (hero) new IntersectionObserver(([entry]) => {
    pastTop = !entry.isIntersecting;
    show();
  }).observe(hero);
  if (footer) new IntersectionObserver(([entry]) => {
    atFooter = entry.isIntersecting;
    show();
  }).observe(footer);
  const link = document.querySelector<HTMLAnchorElement>(".work-tools-link");
  link?.addEventListener("click", (event) => {
    event.preventDefault();
    dock.classList.add("is-shown", "is-open");
    label.setAttribute("aria-expanded", "true");
  });
};

/* Choosing ---------------------------------------------------------------- */

if (toolsRoot) {
  toolsRoot.dataset.option = toolsOption;
  ({ cards: mountToolsCards, drawer: mountToolsDrawer, sentence: mountToolsSentence, dock: mountToolsDock })[toolsOption](toolsRoot);

  // Temporary picker for comparing them, shown near the foot of the page.
  const picker = document.createElement("div");
  picker.className = "tools-picker";
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", "Tools layout");
  picker.innerHTML = toolsOptions
    .map((option) => `<button type="button" data-option="${option}" aria-pressed="${toolsOption === option}">${option.charAt(0).toUpperCase() + option.slice(1)}</button>`)
    .join("");
  document.body.append(picker);
  picker.addEventListener("click", (event) => {
    const option = (event.target as Element).closest<HTMLButtonElement>("button")?.dataset.option;
    if (!option) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tools", option);
    url.hash = "tools";
    window.location.href = url.toString();
  });
  const near = document.querySelector<HTMLElement>(".work-more");
  if (near) new IntersectionObserver(([entry]) => {
    picker.classList.toggle("is-shown", entry.isIntersecting);
  }).observe(near);
}
