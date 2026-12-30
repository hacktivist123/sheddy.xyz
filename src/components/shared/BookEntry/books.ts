import { gsap } from "gsap";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
for (const row of document.querySelectorAll<HTMLElement>(".essay")) {
  const book = row.querySelector<HTMLButtonElement>(".book")!;
  const cover = book.querySelector(".cover");
  const opening = row.querySelector<HTMLElement>(".opening")!;
  const line = row.querySelector(".margin-note path");
  const tilt = getComputedStyle(book).getPropertyValue("--rest");
  let pinned = false;
  let hover = false;
  let dismissed = false;

  function update() {
    const open = pinned || (hover && !dismissed);
    const active = open || row.matches(":focus-within, :hover");
    book.setAttribute("aria-expanded", String(open));
    opening.hidden = !open;
    const timing: gsap.TweenVars = {
      duration: reduced.matches ? 0 : active ? 0.26 : 0.19,
      ease: "power2.out",
      overwrite: "auto",
    };
    gsap.to(book, {
      ...timing,
      "--rest": active ? "0deg" : tilt,
      "--lift": active && !reduced.matches ? "-4px" : "0px",
    });
    gsap.to(cover, { ...timing, rotationY: open ? -58 : 0 });
    gsap.to(line, { ...timing, strokeDashoffset: active ? 0 : 1.05 });
  }
  book.onpointerenter = (event) => {
    if (event.pointerType === "touch") return;
    hover = true;
    update();
  };
  row.onpointerleave = () => {
    hover = dismissed = false;
    update();
  };
  book.onclick = () => {
    pinned = !pinned;
    dismissed = !pinned;
    update();
  };
  row.onkeydown = (event) => {
    if (event.key === "Escape") {
      pinned = false;
      dismissed = true;
      update();
    }
  };
  row.addEventListener("focusin", update);
  row.addEventListener("focusout", (event) => {
    if (!(event.relatedTarget instanceof Node && row.contains(event.relatedTarget))) {
      pinned = false;
      update();
    }
  });
  reduced.addEventListener("change", update);
}
