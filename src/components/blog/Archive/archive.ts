import { shelfMotion, turnBook } from "../shelf-motion";
import { arrow } from "@/components/shared/arrow";
import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";

const archive = document.querySelector<HTMLElement>(".archive")!;
const find = <E extends Element = HTMLElement>(selector: string) =>
  archive.querySelector<E>(selector)!;
const list = find(".entries");
const later = find<HTMLTemplateElement>("#later-posts");
const rows = [...list.children, ...later.content.children] as HTMLElement[];
const topics = [...archive.querySelectorAll<HTMLElement>("[data-topic]")];
const search = find<HTMLInputElement>(".search input");
const menu = find("#topics");
const trigger = find("[popovertarget]");
const picker = find<HTMLInputElement>("#topics input");
const order = find("#order");
const count = find("output");
const years = count.dataset.years;
const number = new Intl.NumberFormat("en-GB", { minimumIntegerDigits: 2 });
const more = find("#more");
const params = new URLSearchParams(location.search);
const size = Number(list.dataset.pageSize);
let limit = Math.max(size, Number(params.get("limit")) || size);
let ascending = params.get("order") === "oldest";
let topic =
  topics.find(
    (t) =>
      t.dataset.topic!.toLowerCase() === params.get("topic")?.toLowerCase(),
  )?.dataset.topic || "All";
let current: HTMLElement | null = null;
search.value = params.get("q") || "";

function save() {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries({
    topic: topic !== "All" && topic,
    q: search.value,
    order: ascending && "oldest",
    limit: limit > size && limit,
    preview: current?.dataset.id,
  })) {
    if (value) url.searchParams.set(key, String(value));
    else url.searchParams.delete(key);
  }
  history.replaceState(history.state, "", url);
}

function toggle(row: HTMLElement, open: boolean, animate = true) {
  const panel = row.querySelector<HTMLElement>(".preview")!;
  const entry = row.querySelector<HTMLElement>(".entry")!;
  const height = entry.offsetHeight;
  gsap.killTweensOf([entry, panel]);
  row.classList.toggle("open", open);
  entry.querySelector("button")!.setAttribute("aria-expanded", String(open));
  panel.inert = !open;
  if (panel.hidden) gsap.set(panel, { height: 0, opacity: 0 });
  panel.hidden = false;
  const timing = {
    duration: animate && motionOK() ? 0.3 : 0,
    ease: "power3.out",
  };
  gsap.fromTo(
    entry,
    { height },
    { ...timing, height: "auto", clearProps: "height" },
  );
  gsap.to(panel, {
    ...timing,
    height: open ? "auto" : 0,
    opacity: open ? 1 : 0,
    onComplete() {
      panel.hidden = !open;
      if (open) panel.style.height = "auto";
    },
  });
}

function show(row: HTMLElement, animate = true) {
  const previous = current;
  current = previous === row ? null : row;
  const above = previous && current && previous.offsetTop < current.offsetTop;
  const top = above ? row.getBoundingClientRect().top : 0;
  if (previous) toggle(previous, false, animate && !above);
  if (above)
    window.scrollBy({
      top: row.getBoundingClientRect().top - top,
      behavior: "instant",
    });
  if (current) toggle(current, true, animate);
  save();
}

const entries = rows.map((row) => {
  const tags = JSON.parse(row.dataset.tags!) as string[];
  return {
    row,
    tags,
    text: [row.querySelector<HTMLElement>("h2")!.textContent, ...tags]
      .join(" ")
      .toLowerCase(),
  };
});

list.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const row = event.target.closest(".entry button")?.closest("article");
  if (row) show(row);
});

function refresh(reset = true) {
  if (reset) {
    if (current) show(current, false);
    limit = size;
  }
  const q = search.value.trim().toLowerCase();
  const filtered = topic !== "All" || !!q;
  const matches = entries.filter(
    ({ tags, text }) =>
      (topic === "All" || tags.includes(topic)) && text.includes(q),
  );
  if (ascending) matches.reverse();
  const total = matches.length;
  const visible = matches.slice(0, limit).map(({ row }) => row);
  const yearCounts = new Map<string, number>();
  for (const { row } of matches) {
    const year = row.dataset.year!;
    yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);
  }
  visible.forEach((row, i) => {
    const label = row.querySelector<HTMLElement>(".year")!;
    const year = row.dataset.year!;
    label.hidden = visible[i - 1]?.dataset.year === year;
    if (!label.hidden) {
      const n = yearCounts.get(year);
      const small = document.createElement("small");
      small.textContent = n + (n === 1 ? " post" : " posts");
      label.replaceChildren(year, small);
    }
  });
  list.replaceChildren(...visible);
  more.textContent =
    "Show the other " +
    (total - limit) +
    (total - limit === 1 ? " post" : " posts");
  for (const button of topics)
    button.setAttribute("aria-pressed", String(topic === button.dataset.topic));
  trigger.classList.toggle(
    "active",
    !!menu.querySelector<HTMLElement>("[aria-pressed=true]")!,
  );
  const suffix = topic !== "All" ? topic : q ? "Search" : years;
  count.textContent =
    number.format(total) +
    " " +
    (filtered ? "result" : "post") +
    (total === 1 ? "" : "s") +
    (suffix ? `   /   ${suffix}` : "");
  order.innerHTML = filtered
    ? "Clear filter"
    : ascending
      ? `Oldest first ${arrow("up")}`
      : `Newest first ${arrow("down")}`;
  more.hidden = total <= limit;
  find("#empty").hidden = total !== 0 || !rows.length;
  save();
}

function choose(value: string) {
  topic = value;
  if (menu.matches(":popover-open")) menu.hidePopover();
  refresh();
}
topics.forEach(
  (button) => (button.onclick = () => choose(button.dataset.topic!)),
);
function reset() {
  search.value = "";
  choose("All");
}
find<HTMLButtonElement>("#empty button").onclick = () => {
  reset();
  search.focus();
};
order.onclick = () => {
  if (topic !== "All" || search.value.trim()) return reset();
  ascending = !ascending;
  refresh();
};
more.onclick = () => {
  const first = list.childElementCount;
  limit = rows.length;
  refresh(false);
  list.children[first]?.querySelector("a")?.focus({ preventScroll: true });
};
search.oninput = () => refresh();
const filterTopics = () => {
  const options = menu.querySelectorAll("button");
  for (const option of options)
    option.hidden = !option.textContent
      .toLowerCase()
      .includes(picker.value.trim().toLowerCase());
  menu.querySelector("p")!.hidden = [...options].some((o) => o.offsetWidth);
};
picker.oninput = filterTopics;
function place() {
  if (!menu.matches(":popover-open")) return;
  const rect = trigger.getBoundingClientRect();
  menu.style.left =
    Math.min(
      innerWidth - menu.offsetWidth - 14,
      Math.max(14, rect.right - menu.offsetWidth),
    ) + "px";
  menu.style.top =
    (rect.bottom + menu.offsetHeight + 12 > innerHeight
      ? Math.max(8, rect.top - menu.offsetHeight - 8)
      : rect.bottom + 8) + "px";
}
menu.addEventListener("beforetoggle", (event) => {
  if (event.newState === "open") picker.value = "";
});
menu.addEventListener("toggle", () => {
  if (!menu.matches(":popover-open")) return;
  filterTopics();
  place();
  picker.focus({ preventScroll: true });
});
window.addEventListener("resize", place);
window.addEventListener("scroll", place, { passive: true });
document.addEventListener("keydown", (e) => {
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    document.querySelector<HTMLElement>(":modal") ||
    menu.matches(":popover-open") ||
    document.body.classList.contains("composing")
  )
    return;
  if (e.key === "Escape") {
    if (e.target === search && search.value) return;
    if (current) {
      current.querySelector("button")!.focus({ preventScroll: true });
      show(current);
    } else search.blur();
  }
});
const initial = rows.find((row) => row.dataset.id === params.get("preview"));
refresh(false);
if (initial && list.contains(initial)) show(initial, false);

const spines = [...archive.querySelectorAll<HTMLAnchorElement>(".spine")];
const feature = find<HTMLAnchorElement>(".feature");
const cascade = spines.length ? shelfMotion(find(".timeline"), spines) : undefined;
let selected = spines.at(-1);
let stopTurn: (() => void) | undefined;
function selectSpine(spine: HTMLAnchorElement, animate = true) {
  if (selected === spine) return;
  if (selected) {
    selected.tabIndex = -1;
    selected.removeAttribute("aria-current");
  }
  selected = spine;
  spine.tabIndex = 0;
  spine.setAttribute("aria-current", "true");
  const row = rows.find((item) => item.dataset.id === spine.dataset.post)!;
  const jacket = row.querySelector<HTMLElement>(".jacket")!;
  const face = find(".face");
  stopTurn?.();
  face.querySelector(".book-front")!.replaceChildren(jacket.cloneNode(true));
  face.style.setProperty("--cloth", spine.style.getPropertyValue("--ink-color"));
  feature.setAttribute("aria-label", row.querySelector("h2")!.textContent!);
  cascade?.(spine, animate);
  if (animate && motionOK())
    stopTurn = turnBook(face, true, face.offsetWidth, spine.offsetWidth);
  feature.href = spine.href;
  find(".duration").textContent =
    row.dataset.date +
    " · " +
    (spine === spines.at(-1) ? "Latest / " : "") +
    row.dataset.minutes +
    " min";
}
spines.forEach((spine, i) => {
  let previewOnly = false;
  let hover: number | undefined;
  spine.onpointerenter = (event) => {
    if (
      event.pointerType === "mouse" &&
      !spine.parentElement!.querySelector(":focus-visible")
    )
      hover = window.setTimeout(() => selectSpine(spine), 80);
  };
  spine.onpointerleave = () => clearTimeout(hover);
  spine.onpointerdown = (event) => {
    clearTimeout(hover);
    // Capture the selection before touch focus can change it.
    previewOnly = event.pointerType !== "mouse" && selected !== spine;
  };
  spine.onfocus = () => {
    if (spine.matches(":focus-visible")) selectSpine(spine, false);
  };
  spine.onclick = (event) => {
    if (previewOnly && event.detail > 0) event.preventDefault();
    previewOnly = false;
    selectSpine(spine);
  };
  spine.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      Home: 0,
      End: spines.length - 1,
    }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    spines[target]?.focus();
  };
});
if (spines.length) {
  const timeline = find(".timeline");
  const key = "writing:last-feature";
  function pickBook() {
    let previous: string | null = null;
    try {
      previous = localStorage.getItem(key);
    } catch {}
    const pool = spines.filter((spine) => spine.dataset.post !== previous);
    const book = pool[Math.floor(Math.random() * pool.length)] ?? spines[0];
    timeline.scrollLeft =
      book.offsetLeft - (timeline.clientWidth - book.offsetWidth) / 2;
    cascade?.(book, false);
    selectSpine(book, false);
    try {
      localStorage.setItem(key, book.dataset.post!);
    } catch {}
  }
  pickBook();
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && !timeline.querySelector(":focus-visible"))
      pickBook();
  });
}
