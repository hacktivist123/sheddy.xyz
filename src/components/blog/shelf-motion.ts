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
        edge.parentElement!.getAttribute("aria-current") === "true"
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
