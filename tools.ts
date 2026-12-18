// Tools & plugins on the Work page: things I've built, kept quiet beside the
// work but always to hand. Edit the list below; every layout reads it.
// Being chosen with ?tools=<option> (Sentence is the default):
//   sentence — a single line of text naming the tools; pointing at a name
//              brings up a small card with what it is.
//   chips    — the tools as a row of small pills; the one you point at turns
//              ink and one line underneath says what it does.
//   log      — read like a changelog down a thin line: when, the name and
//              version, what kind of thing it is and one line.
//   window   — the names on the left; the one chosen opens in a small app
//              window beside them.

interface WorkTool {
  name: string;
  kind: string;
  about: string;
  href: string;
  mark: "circle" | "square" | "triangle";
  // For the log: when it last changed and which version it's on.
  date: string;
  version: string;
}

// Placeholders until the real tools are in.
const workTools: WorkTool[] = [
  { name: "Tool one", kind: "Figma plugin", about: "One line on what it does and who it’s for.", href: "#", mark: "circle", date: "Nov 26", version: "v1.2" },
  { name: "Tool two", kind: "Web tool", about: "One line on what it does and who it’s for.", href: "#", mark: "square", date: "Aug 26", version: "v1.0" },
  { name: "Tool three", kind: "Plugin", about: "One line on what it does and who it’s for.", href: "#", mark: "triangle", date: "Mar 26", version: "v0.4" },
];

type ToolsOption = "sentence" | "chips" | "log" | "window";

const toolsOptions: ToolsOption[] = ["sentence", "chips", "log", "window"];
const toolsAsked = new URLSearchParams(window.location.search).get("tools");
const toolsOption = toolsOptions.find((option) => option === toolsAsked) ?? "sentence";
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

/* Chips ------------------------------------------------------------------- */

const mountToolsChips = (root: HTMLElement) => {
  root.innerHTML = `
    <p class="tools-label">/ Tools &amp; plugins <span class="tools-count">(${toolsCount})</span></p>
    <div class="tools-chips__body">
      <ul class="tools-chips__list">
        ${workTools.map((tool, n) => `
          <li>
            <a class="tools-chip" href="${tool.href}" data-n="${n}">
              ${toolMark(tool)}
              <span>${tool.name}</span>
              <span class="tools-chip__kind">${tool.kind}</span>
            </a>
          </li>`).join("")}
      </ul>
      <p class="tools-chips__about" aria-live="polite"></p>
    </div>`;
  const about = root.querySelector<HTMLElement>(".tools-chips__about") as HTMLElement;
  const chips = [...root.querySelectorAll<HTMLElement>(".tools-chip")];
  let timer = 0;
  const show = (n: number) => {
    chips.forEach((chip, i) => chip.classList.toggle("is-active", i === n));
    about.classList.add("is-changing");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      about.textContent = workTools[n].about;
      about.classList.remove("is-changing");
    }, 180);
  };
  chips.forEach((chip, n) => {
    chip.addEventListener("pointerenter", () => show(n));
    chip.addEventListener("focus", () => show(n));
  });
  show(0);
};

/* Log --------------------------------------------------------------------- */

const mountToolsLog = (root: HTMLElement) => {
  root.innerHTML = `
    <p class="tools-label">/ Tools &amp; plugins <span class="tools-count">(${toolsCount})</span></p>
    <ul class="tools-log__list">
      ${workTools.map((tool) => `
        <li>
          <a class="tools-log__row" href="${tool.href}">
            <span class="tools-log__date">${tool.date}</span>
            <span class="tools-log__name">${tool.name}<span class="tools-log__version">${tool.version}</span></span>
            <span class="tools-log__kind">${tool.kind}</span>
            <span class="tools-log__about">${tool.about}</span>
            <span class="tools-log__arrow" aria-hidden="true">↗</span>
          </a>
        </li>`).join("")}
    </ul>`;
};

/* Window ------------------------------------------------------------------ */

const mountToolsWindow = (root: HTMLElement) => {
  root.innerHTML = `
    <p class="tools-label">/ Tools &amp; plugins <span class="tools-count">(${toolsCount})</span></p>
    <div class="tools-window__body">
      <ul class="tools-window__names">
        ${workTools.map((tool, n) => `
          <li><button class="tools-window__name" type="button" data-n="${n}" aria-pressed="false">${tool.name} <span>${String(n + 1).padStart(2, "0")}</span></button></li>`).join("")}
      </ul>
      <div class="tools-window__frame">
        <div class="tools-window__bar" aria-hidden="true">
          <span class="tools-window__dots"><i></i><i></i><i></i></span>
          <span class="tools-window__title"></span>
          <span></span>
        </div>
        <div class="tools-window__screen" aria-live="polite"></div>
      </div>
    </div>`;
  const names = [...root.querySelectorAll<HTMLButtonElement>(".tools-window__name")];
  const title = root.querySelector<HTMLElement>(".tools-window__title") as HTMLElement;
  const screen = root.querySelector<HTMLElement>(".tools-window__screen") as HTMLElement;
  let shown = -1;
  let timer = 0;
  const open = (n: number) => {
    if (n === shown) return;
    shown = n;
    names.forEach((name, i) => name.setAttribute("aria-pressed", String(i === n)));
    const tool = workTools[n];
    screen.classList.add("is-changing");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      title.textContent = tool.name;
      screen.innerHTML = `${toolMark(tool)}<span class="tools-window__kind">${tool.kind}</span><p class="tools-window__about">${tool.about}</p><a class="tools-window__open" href="${tool.href}">Open ${tool.name} ↗</a>`;
      screen.classList.remove("is-changing");
    }, 200);
  };
  names.forEach((name, n) => {
    name.addEventListener("click", () => open(n));
    name.addEventListener("pointerenter", () => open(n));
  });
  open(0);
};

/* Choosing ---------------------------------------------------------------- */

if (toolsRoot) {
  toolsRoot.dataset.option = toolsOption;
  ({ sentence: mountToolsSentence, chips: mountToolsChips, log: mountToolsLog, window: mountToolsWindow })[toolsOption](toolsRoot);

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
