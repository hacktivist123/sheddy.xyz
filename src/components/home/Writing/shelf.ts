import { gsap } from "gsap";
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
    const book = books[i];
    const animate = !keyboard && motionOK();
    gsap.killTweensOf(books);
    const before = books.map((b) => b.getBoundingClientRect().left);
    gsap.set(books, { clearProps: "x,transform" });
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
    if (!animate) return;
    const offsets = books.map(
      (b, j) => before[j] - b.getBoundingClientRect().left,
    );
    books.forEach((b, j) => {
      if (b !== book && offsets[j])
        gsap.fromTo(
          b,
          { x: offsets[j] },
          { x: 0, duration: 0.28, ease: "power3.out", clearProps: "transform" },
        );
    });
    gsap.fromTo(
      book.querySelector(".jacket"),
      { rotationY: -65, opacity: 0.6 },
      {
        rotationY: 6,
        opacity: 1,
        duration: 0.28,
        ease: "power3.out",
        overwrite: true,
        clearProps: "transform,opacity",
      },
    );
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
