// Tools & plugins on the homepage, right after What I shape: what I make for
// clients, then what I've made for other designers. It sits on the same
// columns and speaks the same way: the one in focus is ink, the rest are grey.
// One large sentence names the tools, each with its mark; the one in focus is
// spelled out on a single line underneath, and the large mark on the left
// takes its shape. Edit the list below.

interface Tool {
  name: string;
  kind: string;
  version: string;
  about: string;
  mark: "circle" | "square" | "triangle";
  // Leave href out until there's somewhere to go; it reads "Soon" until then.
  href?: string;
}

// Placeholders until the real tools are in.
const tools: Tool[] = [
  { name: "Tool one", kind: "Figma plugin", version: "v1.2", about: "One line on what it does and who it’s for.", mark: "circle" },
  { name: "Tool two", kind: "Web tool", version: "v1.0", about: "One line on what it does and who it’s for.", mark: "square" },
  { name: "Tool three", kind: "Plugin", version: "v0.4", about: "One line on what it does and who it’s for.", mark: "triangle" },
];

const toolsRoot = document.querySelector<HTMLElement>("[data-tools]");

const toolShapes = {
  circle: '<circle r="9" />',
  square: '<rect x="-8" y="-8" width="16" height="16" />',
  triangle: '<path d="M0 -9 9.5 7.5H-9.5z" />',
};

const toolMark = (tool: Tool) =>
  `<svg class="tool-mark" viewBox="-9.5 -9.5 19 19" aria-hidden="true">${toolShapes[tool.mark]}</svg>`;

const toolLink = (tool: Tool) =>
  tool.href
    ? `<a class="text-link tools-open" href="${tool.href}">Open ${tool.name} <span class="arrow" aria-hidden="true"></span></a>`
    : `<span class="tools-open tools-open--soon">Soon</span>`;

// The large mark: every shape is drawn with the same points, one every few
// degrees from the middle out, so one can turn into another.
const toolMarkPoints = 72;
const toolOutline = (mark: Tool["mark"]) => {
  const reach = {
    circle: () => 46,
    square: (angle: number) => 40 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))),
    // Three sides: the distance to whichever one this direction meets.
    triangle: (angle: number) => 27 / Math.max(...[90, 210, 330].map((side) => Math.cos(angle - (side * Math.PI) / 180))),
  }[mark];
  const middle = mark === "triangle" ? 59 : 50;
  const points = Array.from({ length: toolMarkPoints }, (_, n) => {
    const angle = (n / toolMarkPoints) * Math.PI * 2 - Math.PI / 2;
    const distance = reach(angle);
    return `${(50 + Math.cos(angle) * distance).toFixed(2)}% ${(middle + Math.sin(angle) * distance).toFixed(2)}%`;
  });
  return `polygon(${points.join(", ")})`;
};

const mountTools = (root: HTMLElement) => {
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
    <div class="tools__side">
      <p class="tools__label">/ Tools &amp; plugins</p>
      <span class="tools__mark" aria-hidden="true"></span>
    </div>
    <div class="tools-sentence">
      <p class="tools-sentence__text" data-uncover>Off the clock, I build small tools for designers: ${joined}.</p>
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
  const mark = root.querySelector<HTMLElement>(".tools__mark") as HTMLElement;
  let active = -1;
  const focus = (n: number) => {
    if (n === active) return;
    active = n;
    mark.style.clipPath = toolOutline(tools[n].mark);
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
    // Names with nowhere to go yet still answer Enter and Space.
    link.addEventListener("keydown", (event) => {
      if (tools[n].href || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      focus(n);
    });
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) focus(n);
    });
  });
  focus(0);
};

if (toolsRoot) mountTools(toolsRoot);
