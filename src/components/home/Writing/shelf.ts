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
  let current = 0;
  function select(index: number, keyboard = false) {
    if (!shelf) return;
    const i = (index + books.length) % books.length;
    if (i === current) return;
    const book = books[i];
    books[current].setAttribute("aria-pressed", "false");
    books[current].setAttribute(
      "aria-label",
      info[current].querySelector("a")!.textContent!,
    );
    books[current].tabIndex = -1;
    info[current].hidden = true;
    current = i;
    book.setAttribute("aria-pressed", "true");
    book.setAttribute(
      "aria-label",
      "Open article: " + info[i].querySelector("a")!.textContent,
    );
    book.tabIndex = 0;
    info[i].hidden = false;
    if (keyboard) book.focus({ preventScroll: true });
    const left = books
      .slice(0, i)
      .reduce(
        (x, b) => x + parseFloat(b.style.getPropertyValue("--depth")) + 3,
        0,
      );
    shelf.scrollTo({ left, behavior: motionOK() ? "smooth" : "instant" });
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
