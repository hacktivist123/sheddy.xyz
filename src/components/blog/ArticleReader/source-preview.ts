import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";

export function sourcePreview(link: HTMLAnchorElement, title: string) {
  const wrap = document.createElement("span");
  wrap.className = "reference";
  link.replaceWith(wrap);
  const button = document.createElement("button");
  button.className = "preview-source";
  button.setAttribute("aria-label", "Preview " + title);
  const card = document.createElement("span");
  card.className = "source-card";
  card.popover = "auto";
  card.id = "source-" + link.dataset.number;
  button.popoverTargetElement = card;
  const destination = document.createElement("a");
  destination.href = link.href;
  const mark = document.createElement("span");
  mark.className = "source-mark";
  mark.dataset.site = link.hostname;
  mark.ariaHidden = "true";
  mark.textContent =
    link.hostname === "git-scm.com"
      ? "git"
      : (link.dataset.domain || link.hostname)[0].toUpperCase();
  const copy = document.createElement("span");
  const name = document.createElement("strong");
  name.textContent = title;
  const address = document.createElement("small");
  address.textContent = link.hostname;
  copy.append(name, address);
  destination.append(mark, copy);
  card.append(destination);
  wrap.append(link, button, card);

  let timer: ReturnType<typeof setTimeout>;
  const isOpen = () => card.matches(":popover-open");
  const cancel = () => clearTimeout(timer);
  function place() {
    if (!isOpen()) return;
    const rect = wrap.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return hide();
    const x = rect.left + rect.width / 2;
    const left = Math.max(
      12,
      Math.min(x - card.offsetWidth / 2, innerWidth - card.offsetWidth - 12),
    );
    const above = card.dataset.side === "above";
    card.style.left = left + "px";
    card.style.top =
      (above ? rect.top - card.offsetHeight - 9 : rect.bottom + 9) + "px";
    card.style.setProperty("--pin", x - left + "px");
  }
  function show() {
    cancel();
    if (document.body.dataset.view === "0" || isOpen()) return;
    card.showPopover();
    // Pick the side before paint and keep it stable as the article scrolls.
    card.dataset.side =
      wrap.getBoundingClientRect().top >= card.offsetHeight + 20
        ? "above"
        : "below";
    place();
    if (motionOK())
      gsap.fromTo(
        destination,
        { opacity: 0, y: card.dataset.side === "above" ? 4 : -4 },
        {
          opacity: 1,
          y: 0,
          duration: 0.16,
          ease: "power2.out",
          overwrite: true,
          clearProps: "opacity,transform",
        },
      );
  }
  function hide() {
    cancel();
    if (isOpen()) card.hidePopover();
  }
  wrap.onpointerenter = (e) => {
    cancel();
    if (e.pointerType === "mouse") timer = setTimeout(show, 130);
  };
  wrap.onpointerleave = (e) => {
    cancel();
    if (e.pointerType === "mouse" && !wrap.matches(":focus-within"))
      timer = setTimeout(hide, 140);
  };
  card.onpointerenter = cancel;
  link.addEventListener("focus", () => {
    if (link.matches(":focus-visible")) show();
  });
  wrap.addEventListener("focusout", (e) => {
    if (!(e.relatedTarget instanceof Node && wrap.contains(e.relatedTarget)))
      hide();
  });
  card.addEventListener("toggle", () => {
    if (isOpen()) {
      place();
      window.addEventListener("resize", place);
      window.addEventListener("scroll", place, { passive: true });
    } else {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    }
  });
  button.onpointerdown = cancel;
  // Place a touch preview before the next paint, including when the link wraps near a screen edge.
  button.onclick = (e) => {
    e.preventDefault();
    if (isOpen()) hide();
    else show();
  };
}
