import {
  shelfMotion,
  turnBook,
  turnTiming,
} from "@/components/blog/shelf-motion";
import { motionOK } from "@/lib/motion";

const shelf = document.querySelector<HTMLElement>("#writing .volumes-row");
if (shelf) {
  const books = [...shelf.querySelectorAll<HTMLButtonElement>(".volume")];
  const info = [
    ...document.querySelectorAll<HTMLElement>("#writing .book-info"),
  ];
  const [prev, next] = document.querySelectorAll<HTMLButtonElement>(
    "#writing .shelf-controls button",
  );
  const cascade = shelfMotion(shelf, books);
  let current = 0;
  let reset: (() => void)[] = [];
  const turns = new Map<HTMLButtonElement, ReturnType<typeof turnBook>>();
  function select(index: number, keyboard = false) {
    if (!shelf) return;
    const i = (index + books.length) % books.length;
    const book = books[i];
    const animate = !keyboard && motionOK();
    const previous = books[current];
    if (book === previous) return;
    const before = books.map((b) => b.getBoundingClientRect().left);
    // Continue interrupted turns from the same frame as the sliding books.
    const starts = books.map((b) => turns.get(b)?.progress() ?? (b === previous ? 1 : 0));
    turns.forEach((stop) => stop());
    turns.clear();
    reset.forEach((stop) => stop());
    reset = [];
    books[current].setAttribute("aria-pressed", "false");
    books[current].setAttribute(
      "aria-label",
      info[current].querySelector("a")!.textContent!,
    );
    books[current].tabIndex = -1;
    info[current].hidden = true;
    current = i;
    book.setAttribute(
      "aria-label",
      "Open article: " + info[i].querySelector("a")!.textContent!,
    );
    book.tabIndex = 0;
    book.setAttribute("aria-pressed", "true");
    info[i].hidden = false;
    const x = book.offsetLeft - (shelf.clientWidth - book.offsetWidth) / 2;
    shelf.scrollTo({ left: x, behavior: "instant" });
    if (keyboard) book.focus({ preventScroll: true });
    cascade(book, animate);
    if (!animate) return;
    const offsets = books.map(
      (b, j) => before[j] - b.getBoundingClientRect().left,
    );
    const depth = previous.offsetWidth,
      width = book.offsetWidth;
    books.forEach((b, j) => {
      const opening = b === book;
      if (starts[j] !== Number(opening))
        turns.set(b, turnBook(b, opening, width, depth, starts[j]));
      if (!offsets[j]) return;
      const slide = b.animate(
        [
          { transform: `translateX(${offsets[j]}px)` },
          { transform: "translateX(0)" },
        ],
        turnTiming,
      );
      reset.push(() => slide.cancel());
    });
  }
  books.forEach((book, i) => {
    book.onclick = () => {
      if (i === current) info[i].querySelector("a")!.click();
      else select(i);
    };
    book.onkeydown = (e) => {
      const keys: Record<string, number> = {
        ArrowLeft: i - 1,
        ArrowRight: i + 1,
        Home: 0,
        End: books.length - 1,
      };
      if (!Object.hasOwn(keys, e.key) || e.altKey || e.metaKey || e.ctrlKey)
        return;
      e.preventDefault();
      select(keys[e.key], true);
    };
  });
  if (prev) prev.onclick = () => select(current - 1);
  if (next) next.onclick = () => select(current + 1);
}
