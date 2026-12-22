// Tools & plugins on the homepage, right after What I shape: what I make for
// clients, then what I've made for other designers. It sits on the same
// columns and speaks the same way: the one in focus is ink, the rest are grey.
// Edit the list below; both layouts read it.
// Being chosen with ?tools=<option> (Sentence is the default):
//   sentence — one large sentence naming the tools, each with its mark; the
//              one in focus is spelled out on a single line underneath.
//   window   — the names beside a small stack of app windows; choosing a name
//              (or a window behind) brings that window to the front.

interface Tool {
  name: string;
  kind: string;
  version: string;
  about: string;
  mark: "circle" | "square" | "triangle";
  tone: "ink" | "stone" | "paper";
  // Leave href out until there's somewhere to go; it reads "Soon" until then.
  href?: string;
  // A screenshot for the window. Without one, a field of the tool's mark.
  image?: string;
}

// Placeholders until the real tools are in.
const tools: Tool[] = [
  { name: "Tool one", kind: "Figma plugin", version: "v1.2", about: "One line on what it does and who it’s for.", mark: "circle", tone: "ink" },
  { name: "Tool two", kind: "Web tool", version: "v1.0", about: "One line on what it does and who it’s for.", mark: "square", tone: "stone" },
  { name: "Tool three", kind: "Plugin", version: "v0.4", about: "One line on what it does and who it’s for.", mark: "triangle", tone: "paper" },
];

type ToolsOption = "sentence" | "window";

const toolsOptions: ToolsOption[] = ["sentence", "window"];
const toolsRoot = document.querySelector<HTMLElement>("[data-tools]");
const toolsStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const toolShapes = {
  circle: '<circle r="9" />',
  square: '<rect x="-8" y="-8" width="16" height="16" />',
  triangle: '<path d="M0 -9 9.5 7.5H-9.5z" />',
};

const toolMark = (tool: Tool) =>
  `<svg class="tool-mark" viewBox="-9.5 -9.5 19 19" aria-hidden="true">${toolShapes[tool.mark]}</svg>`;

const toolLink = (tool: Tool) =>
  tool.href
    ? `<a class="tools-open" href="${tool.href}">Open ${tool.name} <span aria-hidden="true">↗</span></a>`
    : `<span class="tools-open tools-open--soon">Soon</span>`;

/* Sentence ---------------------------------------------------------------- */

const mountToolsSentence = (root: HTMLElement) => {
  const name = (tool: Tool, n: number) => {
    // The mark and the first word stay together when the line breaks.
    const [first, ...rest] = tool.name.split(" ");
    const label = `<span class="tools-sentence__start">${toolMark(tool)}${first}</span>${rest.length ? ` ${rest.join(" ")}` : ""}`;
    return tool.href
      ? `<a class="tools-sentence__name" href="${tool.href}" data-n="${n}">${label}</a>`
      : `<span class="tools-sentence__name" role="button" tabindex="0" data-n="${n}">${label}</span>`;
  };
  const names = tools.map(name);
  const joined = names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  root.innerHTML = `
    <p class="tools__label">/ Tools &amp; plugins</p>
    <div class="tools-sentence">
      <p class="tools-sentence__text">Off the clock, I build small tools for designers: ${joined}.</p>
      <div class="tools-sentence__details" aria-live="polite">
        ${tools.map((tool) => `
          <p class="tools-sentence__detail">
            <span class="tools__kind">${tool.kind} <span>${tool.version}</span></span>
            <span>${tool.about}</span>
            ${toolLink(tool)}
          </p>`).join("")}
      </div>
    </div>`;

  const links = [...root.querySelectorAll<HTMLElement>(".tools-sentence__name")];
  const details = [...root.querySelectorAll<HTMLElement>(".tools-sentence__detail")];
  let active = -1;
  const focus = (n: number) => {
    if (n === active) return;
    active = n;
    links.forEach((link, m) => link.classList.toggle("is-active", m === n));
    details.forEach((detail, m) => {
      detail.classList.toggle("is-shown", m === n);
      detail.inert = m !== n;
    });
  };
  links.forEach((link, n) => {
    // A first tap only brings a tool into focus; the next one opens it.
    let wasActive = true;
    link.addEventListener("pointerdown", (event) => {
      wasActive = event.pointerType === "mouse" || active === n;
    });
    link.addEventListener("click", (event) => {
      if (!wasActive) event.preventDefault();
      wasActive = true;
      focus(n);
    });
    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") focus(n);
    });
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) focus(n);
    });
  });
  focus(0);
};

/* Window ------------------------------------------------------------------ */

const toolFieldColumns = 11;
const toolFieldRows = 7;
const toolFieldGap = 28;

// A field of the tool's mark, standing in for a screenshot.
const toolField = (tool: Tool) => {
  const marks = Array.from({ length: toolFieldColumns * toolFieldRows }, () => `<g>${toolShapes[tool.mark]}</g>`).join("");
  const width = toolFieldColumns * toolFieldGap;
  const height = toolFieldRows * toolFieldGap;
  return `<svg class="tools-window__field" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${marks}</svg>`;
};

// The marks swell around a point, which drifts after the cursor.
const moveToolField = (view: HTMLElement, field: SVGSVGElement, n: number) => {
  const marks = [...field.querySelectorAll<SVGGElement>("g")];
  const rest = { x: [0.3, 0.68, 0.5][n % 3] * toolFieldColumns, y: [0.62, 0.4, 0.55][n % 3] * toolFieldRows };
  const at = { ...rest };
  let to = { ...rest };
  let frame = 0;
  const draw = () => {
    at.x += (to.x - at.x) * 0.08;
    at.y += (to.y - at.y) * 0.08;
    marks.forEach((mark, i) => {
      const x = (i % toolFieldColumns) + 0.5;
      const y = Math.floor(i / toolFieldColumns) + 0.5;
      const near = Math.exp(-((x - at.x) ** 2 + (y - at.y) ** 2) / 7);
      mark.setAttribute("transform", `translate(${x * toolFieldGap} ${y * toolFieldGap}) scale(${(0.16 + near * 0.98).toFixed(3)})`);
    });
    frame = Math.hypot(to.x - at.x, to.y - at.y) > 0.01 ? requestAnimationFrame(draw) : 0;
  };
  const go = (point: { x: number; y: number }) => {
    to = point;
    if (!frame) frame = requestAnimationFrame(draw);
  };
  draw();
  if (toolsStill) return;
  view.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const matrix = field.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    go({ x: point.x / toolFieldGap, y: point.y / toolFieldGap });
  });
  view.addEventListener("pointerleave", () => go({ ...rest }));
};

const mountToolsWindow = (root: HTMLElement) => {
  root.innerHTML = `
    <p class="tools__label">/ Tools &amp; plugins</p>
    <div class="tools-window__side">
      <p class="tools-window__intro">Off the clock, I build small tools for designers.</p>
      <ul class="tools-window__names">
        ${tools.map((tool, n) => `
          <li><button class="tools-window__name" type="button" data-n="${n}" aria-pressed="false">${tool.name}</button></li>`).join("")}
      </ul>
    </div>
    <div class="tools-window__stack" style="--count: ${tools.length}">
      ${tools.map((tool, n) => `
        <article class="tools-window" data-n="${n}" data-tone="${tool.tone}" aria-label="${tool.name}">
          <header class="tools-window__bar">
            <span class="tools-window__dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <span>${tool.name}</span>
            <span class="tools-window__version">${tool.version}</span>
          </header>
          <div class="tools-window__view">
            ${tool.image ? `<img src="${tool.image}" alt="" loading="lazy" decoding="async" />` : toolField(tool)}
          </div>
          <footer class="tools-window__foot">
            <p><span class="tools__kind">${tool.kind}</span>${tool.about}</p>
            ${toolLink(tool)}
          </footer>
        </article>`).join("")}
    </div>`;

  const names = [...root.querySelectorAll<HTMLButtonElement>(".tools-window__name")];
  const windows = [...root.querySelectorAll<HTMLElement>(".tools-window")];
  // Front to back. Choosing one brings it forward; the rest keep their order.
  let order = windows.map((_, n) => n);
  const bring = (n: number) => {
    order = [n, ...order.filter((m) => m !== n)];
    order.forEach((m, depth) => {
      windows[m].style.setProperty("--depth", String(depth));
      windows[m].classList.toggle("is-front", depth === 0);
      windows[m].querySelector<HTMLElement>(".tools-window__foot")!.inert = depth !== 0;
      names[m].setAttribute("aria-pressed", String(depth === 0));
    });
  };
  names.forEach((name, n) => {
    name.addEventListener("click", () => bring(n));
    name.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && order[0] !== n) bring(n);
    });
  });
  windows.forEach((view, n) => {
    view.addEventListener("click", () => {
      if (order[0] !== n) bring(n);
    });
    const field = view.querySelector<SVGSVGElement>(".tools-window__field");
    if (field) moveToolField(view, field, n);
  });
  bring(0);
};

/* Choosing ---------------------------------------------------------------- */

if (toolsRoot) {
  const asked = new URLSearchParams(window.location.search).get("tools");
  const mount = (option: ToolsOption) => {
    toolsRoot.dataset.option = option;
    ({ sentence: mountToolsSentence, window: mountToolsWindow })[option](toolsRoot);
  };

  // Temporary picker for comparing them, shown while the section is in view.
  const picker = document.createElement("div");
  picker.className = "tools-picker";
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", "Tools layout");
  picker.innerHTML = toolsOptions
    .map((option) => `<button type="button" data-option="${option}">${option.charAt(0).toUpperCase() + option.slice(1)}</button>`)
    .join("");
  document.body.append(picker);
  const choose = (option: ToolsOption) => {
    mount(option);
    picker.querySelectorAll<HTMLButtonElement>("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.option === option));
    });
  };
  picker.addEventListener("click", (event) => {
    const option = (event.target as Element).closest<HTMLButtonElement>("button")?.dataset.option as ToolsOption | undefined;
    if (!option) return;
    choose(option);
    const url = new URL(window.location.href);
    url.searchParams.set("tools", option);
    url.hash = "tools";
    window.history.replaceState(null, "", url);
  });
  choose(toolsOptions.find((option) => option === asked) ?? "sentence");
  new IntersectionObserver(([entry]) => {
    picker.classList.toggle("is-shown", entry.isIntersecting);
  }, { rootMargin: "-25% 0px" }).observe(toolsRoot);
}
