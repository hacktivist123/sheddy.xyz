import { gsap } from "gsap";
const root = document.querySelector<HTMLElement>(".topic-page")!;
const search = root.querySelector("input")!;
const more = root.querySelector<HTMLElement>("#more-topics")!;
const rows = [...root.querySelectorAll<HTMLElement>(".row")];
const letters = root.querySelectorAll<HTMLElement>("[data-letter]");
const featuredCount = rows.filter((row) => row.dataset.featured === "true").length;
const hasFeaturedSubset = featuredCount > 0 && featuredCount < rows.length;
// Keep counts and controls such as "Explore" out of the search results.
const searchText = rows.map((row) =>
  Array.from(row.querySelectorAll(".name, .note, .result > span"), (field) =>
    field.textContent.toLowerCase(),
  ).join("\n"),
);
const wide = matchMedia("(min-width:860px)");
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
type TopicPreview = {
  row: HTMLElement;
  panel: HTMLElement;
  trigger: HTMLElement;
};
let active: TopicPreview | null = null,
  pinned = false,
  timer: ReturnType<typeof setTimeout>;
function enter(el: HTMLElement) {
  if (!reduced.matches)
    gsap.fromTo(
      el,
      { opacity: 0, y: 5 },
      {
        opacity: 1,
        y: 0,
        duration: 0.18,
        ease: "power2.out",
        overwrite: true,
        clearProps: "transform,opacity",
      },
    );
}
function close(returnFocus = false) {
  clearTimeout(timer);
  if (!active) return;
  const { trigger, panel } = active;
  panel.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  active = null;
  pinned = false;
  if (returnFocus) trigger.focus({ preventScroll: true });
}
function position() {
  if (!active || !wide.matches) return;
  const { row, panel } = active;
  const rect = row.getBoundingClientRect();
  const top = Math.max(
    12,
    Math.min(
      rect.top + rect.height / 2 - panel.offsetHeight / 2,
      innerHeight - panel.offsetHeight - 12,
    ),
  );
  panel.style.top = Math.round(top - rect.top) + "px";
}
function open(item: TopicPreview, lock = false) {
  clearTimeout(timer);
  if (active === item) {
    pinned ||= lock;
    return;
  }
  close();
  const { row, panel, trigger } = item;
  const y = row.getBoundingClientRect().top;
  active = item;
  pinned = lock;
  panel.hidden = false;
  trigger.setAttribute("aria-expanded", "true");
  panel.querySelector<HTMLElement>(".results")!.scrollTop = 0;
  if (!wide.matches && (y < 0 || y > innerHeight * 0.25))
    row.scrollIntoView({
      block: "start",
      behavior: reduced.matches ? "instant" : "smooth",
    });
  position();
  enter(panel);
}
rows.forEach((row) => {
  const trigger = row.querySelector<HTMLElement>(".trigger")!,
    panel = row.querySelector<HTMLElement>(".panel")!;
  const item = { row, panel, trigger };
  trigger.onpointerenter = (e) => {
    if (!wide.matches || e.pointerType !== "mouse" || pinned) return;
    clearTimeout(timer);
    timer = setTimeout(() => open(item), 150);
  };
  row.onpointerleave = () => {
    if (pinned) return;
    clearTimeout(timer);
    timer = setTimeout(() => close(), 220);
  };
  panel.onpointerenter = () => clearTimeout(timer);
  trigger.onclick = () =>
    active === item && pinned ? close() : open(item, true);
  panel.addEventListener("focusin", () => {
    if (active === item) pinned = true;
  });
  panel.querySelector<HTMLElement>(".close")!.onclick = () => close(true);

  row.addEventListener("focusout", (e) => {
    if (
      active === item &&
      e.relatedTarget instanceof Element &&
      !row.contains(e.relatedTarget) &&
      !e.relatedTarget.closest(".trigger")
    )
      close();
  });
});
document.addEventListener("pointerdown", (e) => {
  if (
    active &&
    e.target instanceof Element &&
    !active.row.contains(e.target) &&
    !e.target.closest(".trigger")
  )
    close();
});
window.addEventListener("resize", position);
window.addEventListener(
  "scroll",
  () => {
    if (!active || !wide.matches) return;
    const r = active.row.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) close();
    else position();
  },
  { passive: true },
);

function filter(letter = "All", all = false) {
  close();
  const q = search.value.trim().toLowerCase();
  const featured = hasFeaturedSubset && !all && !q && letter === "All";
  for (const [i, row] of rows.entries()) {
    row.hidden =
      (featured && row.dataset.featured !== "true") ||
      (letter !== "All" && row.dataset.initial !== letter) ||
      (!!q && !searchText[i].includes(q));
  }
  more.hidden = !featured;
  root.querySelector<HTMLElement>("#empty")!.hidden = rows.some(
    (row) => !row.hidden,
  );
  letters.forEach((b) =>
    b.setAttribute(
      "aria-pressed",
      String(!featured && !q && b.dataset.letter === letter),
    ),
  );
}
letters.forEach(
  (b) =>
    (b.onclick = () => {
      search.value = "";
      filter(b.dataset.letter, true);
    }),
);
more.onclick = () => {
  filter("All", true);
  rows[0]?.querySelector<HTMLElement>(".trigger")?.focus();
};
search.oninput = () => filter();
root.querySelector<HTMLButtonElement>("#empty button")!.onclick = () => {
  search.value = "";
  filter();
  search.focus();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && active) close(true);
  if (
    e.key === "/" &&
    e.target !== search &&
    !e.metaKey &&
    !e.ctrlKey &&
    !document.querySelector<HTMLElement>("dialog[open]") &&
    !e
      .composedPath()
      .some(
        (el) =>
          el instanceof Element &&
          el.matches("input,textarea,[contenteditable]"),
      )
  ) {
    e.preventDefault();
    close();
    search.focus();
  }
});
filter();
