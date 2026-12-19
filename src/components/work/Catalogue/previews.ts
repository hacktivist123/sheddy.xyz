import { gsap } from "gsap";

// Include the desktop preview, which is cloned when the selection changes.
const work = document.querySelector<HTMLElement>(".work")!;
function replaceFailedImage(image: HTMLImageElement) {
  if (image.closest(".story-preview")) {
    const art = work.querySelector<HTMLTemplateElement>("#preview-art")!;
    image.replaceWith(art.content.cloneNode(true));
  } else image.remove();
}
work.addEventListener("error", (event) => {
  if (event.target instanceof HTMLImageElement && event.target.closest(".byline, #articles")) replaceFailedImage(event.target);
}, true);
for (const image of work.querySelectorAll<HTMLImageElement>(".byline img, #articles img")) {
  if (image.complete && !image.naturalWidth) replaceFailedImage(image);
}

const margin = document.querySelector<HTMLElement>("#story-margin")!;
const rows = [...document.querySelectorAll<HTMLElement>("#stories .story")];
let current: HTMLElement | null = null;

function select(row: HTMLElement) {
  if (current === row || !margin.offsetWidth) return;
  current?.removeAttribute("data-current");
  current = row;
  row.dataset.current = "";
  const preview = row.querySelector<HTMLElement>(".story-preview")!.cloneNode(true) as HTMLElement;
  preview.removeAttribute("id");
  preview.hidden = false;
  margin.replaceChildren(preview);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    gsap.from(preview, { opacity: 0.45, y: 4, duration: 0.18, ease: "power2.out" });
}

for (const row of rows) {
  const button = row.querySelector("button")!;
  row.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "touch") select(row);
  });
  row.addEventListener("focusin", () => select(row));
  button.onclick = () => {
    const preview = row.querySelector<HTMLElement>(".story-preview")!;
    preview.hidden = !preview.hidden;
    button.setAttribute("aria-expanded", String(!preview.hidden));
    button.textContent = preview.hidden ? "Preview" : "Close";
  };
}
new ResizeObserver(() => {
  if (margin.offsetWidth) {
    if (!current && rows.length) select(rows[0]);
    return;
  }
  current?.removeAttribute("data-current");
  current = null;
  margin.replaceChildren();
}).observe(margin);
