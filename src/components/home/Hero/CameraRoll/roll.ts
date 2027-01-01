import { arrow } from "@/components/shared/arrow";
import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";

const photos = [
  ["Yellow facade", "A yellow building in the sun at a busy crossing"],
  ["In orbit", "A curve of white lights above a concert crowd"],
  ["Still water", "A white boat reflected in the water below the skyline"],
  ["Cut glass", "A glowing globe of glass beads under a staircase"],
  ["Ironwork", "An ornate black gate beneath a stone arch"],
  ["Under the arches", "Curved steel ribs and glass over a station concourse"],
  ["Out of focus", "Soft white points of light against magenta"],
  ["Coffee break", "Coffee and a pastry on a sunlit wooden table"],
  ["Silver curves", "Curved metal supports against a blue sky"],
  ["After dark", "A Ferris wheel and a lit spire through bare branches"],
  ["On the canal", "A crane by the water beneath wispy clouds"],
  ["Lavender", "Purple flower spikes among green leaves"],
  ["Window grid", "A grid of office windows under scattered clouds"],
  ["Street art", "A painted wall beside a canal crane"],
  ["Fountain", "A floodlit fountain against the night sky"],
  ["House lights", "Rows of suspended lights over a stage"],
  ["Cloud cover", "White clouds framed by glass towers"],
  ["In neon", "A yellow sign reading Low Slow Big Bold on a red wall"],
  ["Red spire", "A Gothic tower lit red and violet at night"],
  ["Closing time", "A warmly lit shop window below a dark facade"],
];
const count = photos.length;
const wrap = (n: number) => ((n % count) + count) % count;
const num = (i: number) => String(i + 1).padStart(2, "0");

function currentFrame() {
  try {
    const frame = Number(sessionStorage.getItem("roll-frame"));
    if (Number.isInteger(frame) && frame >= 0 && frame < count) return frame;
  } catch {}
  return 0;
}

const files = import.meta.glob<ImageMetadata>("/src/assets/roll/*.webp", {
  eager: true,
  import: "default",
});

function loadPhoto(img: HTMLImageElement, i: number, slot: number) {
  img.fetchPriority = slot === 0 ? "high" : Math.abs(slot) === 1 ? "auto" : "low";
  if (img.src) return;
  const path = "/src/assets/roll/" + num(i);
  const full = files[path + ".webp"];
  img.sizes = "(max-width: 550px) 170px, 263px";
  const small = files[path + "-540.webp"];
  img.srcset = `${small.src} ${small.width}w, ${full.src} ${full.width}w`;
  img.src = full.src;
}

export function warmPhoto() {
  loadPhoto(new Image(), currentFrame(), 0);
}

export function cameraRoll(root: HTMLElement) {
  let active = currentFrame(),
    drag: {
      start: number;
      last: number;
      t: number;
      id: number;
      v: number;
    } | null = null,
    skip = false;
  root.innerHTML = `<section class="roll" aria-label="Camera roll">
    <div class="rr-nav"><span class="rr-name">Camera roll</span></div>
    <div class="rr-field">
      ${photos.map(([title, alt], i) => `<button class="print" aria-label="View ${title}" aria-describedby="roll-photo-${i}"><img id="roll-photo-${i}" draggable="false" alt="${alt}"></button>`).join("")}
      <svg class="rr-ticks" viewBox="0 0 800 460" aria-hidden="true">
        ${Array.from({ length: 67 }, (_, i) => `<path d="M400 399v${i % 5 ? 8 : 16}" transform="rotate(${(i - 33) * 2} 400 752)" stroke="#24345b" opacity=".5"/>`).join("")}
        <path d="M393 390l7 7 7-7Z" fill="#2e49ad"/>
      </svg>
    </div>
    <div class="rr-footer">
      <div aria-live="polite" aria-atomic="true"><span class="rr-count"></span><span class="rr-caption"></span></div>
      <span class="rr-tip">Drag the arc</span>
      <div class="rr-arrows"><button aria-label="Previous photo">${arrow("left")}</button><button aria-label="Next photo">${arrow("right")}</button></div>
    </div></section>`;
  const find = <E extends Element = HTMLElement>(s: string) =>
      root.querySelector<E>(s)!,
    all = <E extends Element = HTMLElement>(s: string) =>
      Array.from(root.querySelectorAll<E>(s));
  const field = find(".rr-field"),
    cards = all(".print");
  const images = all<HTMLImageElement>(".print img");
  function caption() {
    const center = images[active];
    loadPhoto(center, active, 0);
    for (const slot of [-1, 1]) {
      const index = wrap(active + slot);
      loadPhoto(images[index], index, slot);
    }
    const stageNext = () => {
      if (!field.isConnected || center !== images[active]) return;
      for (const slot of [-2, 2]) {
        const index = wrap(active + slot);
        loadPhoto(images[index], index, slot);
      }
    };
    if (center.complete) stageNext();
    else center.addEventListener("load", stageNext, { once: true });

    find(".rr-count").textContent =
      "Frame " + num(active) + " / " + num(count - 1);
    find(".rr-caption").textContent = photos[active][0];
    cards.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(active === i)),
    );
    try {
      sessionStorage.setItem("roll-frame", String(active));
    } catch {}
  }
  function layout(duration = 0.29, dx = 0) {
    const w = field.clientWidth,
      h = field.clientHeight;
    if (!w || !h) return;
    const width = Math.min(h * 0.55, w * 0.42),
      height = width * 1.24,
      radius = width * 2.95;
    const animate = duration && motionOK();
    cards.forEach((b, i) => {
      const slot = wrap(i - active + 2) - 2,
        hidden = Math.abs(slot) > 1;
      if (slot > 2) {
        b.hidden = true;
        return;
      }
      const entering = b.hidden;
      b.hidden = false;
      const angle = slot * 0.358 + dx / radius;
      const x = w / 2 + Math.sin(angle) * radius - width / 2;
      const y = h * 0.425 + (1 - Math.cos(angle)) * radius - height / 2;
      b.style.zIndex = String(i === active ? 5 : 4 - Math.abs(slot));
      b.style.pointerEvents = hidden ? "none" : "";
      b.tabIndex = hidden ? -1 : 0;
      b.setAttribute("aria-hidden", String(hidden));
      const end = {
        x,
        y,
        rotation: (angle * 180) / Math.PI,
        opacity: hidden ? 0 : 1,
        overwrite: true,
      };
      if (!dx) Object.assign(end, { width, height });
      if (!animate || entering) {
        gsap.set(b, end);
        return;
      }
      gsap.to(b, { ...end, duration, ease: "power3.out" });
    });
  }
  function choose(i: number) {
    active = wrap(i);
    if (
      document.activeElement instanceof HTMLElement &&
      cards.includes(document.activeElement)
    )
      cards[active].focus({ preventScroll: true });
    caption();
    layout();
  }
  cards.forEach(
    (b, i) =>
      (b.onclick = (e) => {
        if (!skip || !e.detail) choose(i);
      }),
  );
  all<HTMLButtonElement>(".rr-arrows button").forEach(
    (b, i) => (b.onclick = () => choose(active + (i ? 1 : -1))),
  );
  function keys(e: Event) {
    if (!(e instanceof KeyboardEvent)) return;
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      choose(active + (e.key === "ArrowLeft" ? -1 : 1));
    }
  }
  const scope = root.closest("dialog") ?? document;
  scope.addEventListener("keydown", keys);
  field.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    skip = false;
    drag = {
      start: e.clientX,
      last: e.clientX,
      t: e.timeStamp,
      id: e.pointerId,
      v: 0,
    };
  };
  field.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.start;
    if (!skip && Math.abs(dx) < 5) return;
    if (!skip) {
      field.setPointerCapture(e.pointerId);
      skip = true;
    }
    drag.v = (e.clientX - drag.last) / Math.max(1, e.timeStamp - drag.t);
    drag.t = e.timeStamp;
    drag.last = e.clientX;
    if (motionOK()) layout(0, dx);
  };
  field.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.start,
      v = e.timeStamp - drag.t < 90 ? drag.v : 0;
    drag = null;
    if (!skip) return;
    if (
      Math.abs(dx) > Math.min(60, field.clientWidth * 0.14) ||
      Math.abs(v) > 0.48
    )
      choose(active + (dx < 0 ? 1 : -1));
    else layout(0.18);
  };
  field.onpointercancel = () => {
    drag = null;
    layout(0.17);
  };
  caption();
  layout(0);
  const size = new ResizeObserver(() => layout(0));
  size.observe(field);
  return () => {
    scope.removeEventListener("keydown", keys);
    size.disconnect();
    gsap.killTweensOf(cards);
  };
}
