import "./shelf-motion.css";
import { motionOK } from "@/lib/motion";

// Tilt only the artwork. The links, year labels and touch targets stay put.
export function shelfMotion(row: HTMLElement, books: HTMLElement[]) {
  const bindings = books.map(
    (book) => book.querySelector<HTMLElement>(".book-edge")!,
  );
  let lastScroll = row.scrollLeft;
  function lean(start: number) {
    if (!motionOK()) return;
    const first = Math.max(0, Math.min(start, books.length - 4));
    const delay = [0, 36, 64, 86];
    for (const [step, edge] of bindings.slice(first, first + 4).entries()) {
      if (
        edge.getAnimations().length ||
        edge.parentElement!.getAttribute("aria-pressed") === "true"
      )
        continue;
      const angle = (4 - step * 0.85) * Math.min(1, edge.offsetWidth / 38);
      edge.animate(
        [
          { transform: "rotate(0deg)", easing: "cubic-bezier(.42,0,.68,1)" },
          {
            transform: `rotate(${angle}deg)`,
            offset: 0.42,
            easing: "cubic-bezier(.24,.8,.25,1)",
          },
          { transform: "rotate(0deg)" },
        ],
        { duration: 285, delay: delay[step] },
      );
    }
  }

  // A native swipe passes a book under the center of the shelf. Leave scrolling
  // to the browser and ignore the automatic scroll when centering a selection.
  row.addEventListener("scroll", () => {
    if (!motionOK() || Math.abs(row.scrollLeft - lastScroll) < 48) return;
    lastScroll = row.scrollLeft;
    const rect = row.getBoundingClientRect();
    const target = document.elementFromPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );
    const index = books.findIndex((book) => book.contains(target));
    if (index >= 0) lean(index);
  });

  return (book: HTMLElement, animate: boolean) => {
    lastScroll = row.scrollLeft;
    if (animate) lean(books.indexOf(book));
  };
}

// The cover and spine meet at one moving hinge. Match their projected widths
// to the space the neighboring books give up as they slide across the shelf.
export const turnTiming = {
  duration: 400,
  easing: "cubic-bezier(.22,.65,.24,1)",
};

export function turnBook(
  host: HTMLElement,
  opening: boolean,
  width: number,
  depth: number,
  start = opening ? 0 : 1,
) {
  const front = host.querySelector<HTMLElement>(".book-front")!;
  const edge = host.querySelector<HTMLElement>(".book-edge")!;
  edge.getAnimations().forEach((a) => a.cancel());
  host.style.setProperty("--cover-width", width + "px");
  host.style.setProperty("--spine-width", depth + "px");
  host.setAttribute("data-turn", "");
  const coverFrames = [],
    spineFrames = [];
  const end = opening ? 1 : 0;
  for (let i = 0; i <= 12; i++) {
    const t = start + (end - start) * (i / 12);
    const hinge = depth * (1 - t);
    const lift = -5 * Math.sin(Math.PI * t);
    const cover = Math.acos(t * Math.cos(Math.PI / 36));
    const spine = Math.acos(1 - t);
    coverFrames.push({
      transform: `translate(${hinge}px,${lift}px) perspective(1500px) rotateY(${cover}rad)`,
    });
    spineFrames.push({
      transform: `translate(${hinge - depth}px,${lift}px) perspective(1500px) rotateY(${-spine}rad)`,
    });
  }
  const a = front.animate(coverFrames, turnTiming);
  const b = edge.animate(spineFrames, turnTiming);
  function reset() {
    a.onfinish = null;
    a.cancel();
    b.cancel();
    host.removeAttribute("data-turn");
    host.style.removeProperty("--cover-width");
    host.style.removeProperty("--spine-width");
  }
  a.onfinish = reset;
  reset.progress = () => {
    const progress = a.effect?.getComputedTiming().progress ?? 1;
    return start + (end - start) * progress;
  };
  return reset;
}
