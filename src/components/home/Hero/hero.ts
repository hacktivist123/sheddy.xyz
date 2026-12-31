import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";
const ideas = [
  () => import("./CameraRoll/roll").then((m) => m.cameraRoll),
  () => import("./challenge").then((m) => m.challenge),
  () => import("./notebook").then((m) => m.notebook),
];
const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const stage = $("#stage"),
  buttons = [...stage.querySelectorAll<HTMLButtonElement>(".object")];
const content = $("#content"),
  dialog = content.closest("dialog")!;
let cleanup: (() => void) | void | null,
  outside = false;
function move(elem: Element, props: gsap.TweenVars, duration = 0.21) {
  gsap.to(elem, {
    ...props,
    overwrite: "auto",
    ease: "power3.out",
    duration: motionOK() ? duration : 0,
  });
}
const cue = $("#cue"),
  words = cue.firstElementChild!;
const two = stage.querySelector(".two")!,
  three = stage.querySelector(".three")!,
  noun = $("#noun"),
  ending = $("#ending");
let active: number | null = null;
let timer: ReturnType<typeof setTimeout>;
let sequence: gsap.core.Timeline | undefined;
function clear() {
  clearTimeout(timer);
  if (active !== null) hover(active, false);
}
function hint(i: number | null) {
  active = i;
  sequence?.kill();
  const speed = motionOK() ? 1 : 0;
  const stacked = getComputedStyle(two).flexDirection === "column";
  const gap = cue.offsetHeight + 3;
  const shifts = [
    i === 0,
    i === 0 || i === 1,
    i === 1 && stacked,
    i === 2 && stacked,
  ];
  const timeline = gsap.timeline({
    defaults: { ease: "power3.out", overwrite: "auto" },
  });
  sequence = timeline;
  [two, three, noun, ending].forEach((node, k) =>
    timeline.to(
      node,
      {
        "--cue-offset": shifts[k] ? gap + "px" : "0px",
        duration: (i === null ? 0.22 : 0.26) * speed,
      },
      0,
    ),
  );
  if (i === null) {
    timeline.to(
      words,
      { yPercent: -100, opacity: 0, duration: 0.11 * speed },
      0,
    );
    return;
  }
  const el = buttons[i],
    row = el.parentElement!;
  words.textContent = el.getAttribute("aria-label");
  const rect = stage.getBoundingClientRect(),
    box = el.getBoundingClientRect();
  const x = box.left + box.width / 2 - rect.left;
  cue.style.left =
    Math.max(
      cue.offsetWidth / 2,
      Math.min(rect.width - cue.offsetWidth / 2, x),
    ) + "px";
  cue.style.top =
    el.closest<HTMLElement>("h1 > .line")!.offsetTop + row.offsetHeight + "px";
  timeline.fromTo(
    words,
    { yPercent: -105, rotationX: -38, opacity: 0 },
    { yPercent: 0, rotationX: 0, opacity: 1, duration: 0.23 * speed },
    0.055 * speed,
  );
}
function reveal(i: number) {
  clearTimeout(timer);
  if (active === i || dialog.open) return;
  clear();
  hover(i, true);
}
function hover(i: number, on: boolean) {
  if (on) hint(i);
  else hint(null);
  if (!motionOK()) return;
  if (i === 0) {
    move($(".photos .first"), {
      xPercent: on ? -14 : 0,
      rotation: on ? -9 : 0,
      scale: on ? 0.89 : 1,
    });
    move($(".photos .second"), {
      xPercent: on ? 22 : 0,
      yPercent: on ? -12 : 0,
      rotation: on ? 8 : 0,
      scale: on ? 1.25 : 1,
    });
    $(".photos .second").style.zIndex = on ? "1" : "0";
  }
}
let turn = 0;
let volume = 0;
function advance(i: number) {
  if (!motionOK()) return;
  if (i === 1) {
    $(".cube").style.setProperty("--angle", (-24 - 90 * ++turn) + "deg");
  } else if (i === 2) {
    const books = [...stage.querySelectorAll<HTMLElement>(".volumes > span")];
    volume = (volume + 1) % books.length;
    books.forEach((book, j) => {
      const open = j === volume;
      book.toggleAttribute("data-open", open);
      // The spine and face occupy fixed slots. Move and scale the binding only.
      const offset = j === 0 ? 0 : j <= volume ? -0.39 : 0;
      move(
        book,
        {
          x: offset * parseFloat(getComputedStyle(book).fontSize),
          scaleX: (open ? 0.56 : 0.17) / (j === 0 ? 0.56 : 0.17),
          transformOrigin: "left",
        },
        0.28,
      );
      move(
        book.querySelector("svg")!,
        {
          opacity: open ? 1 : 0,
          scaleX: open ? (j === 0 ? 1 : 0.17 / 0.56) : 0.15,
        },
        0.23,
      );
    });
  }
}
function openIdea(i: number, trigger: HTMLElement) {
  $("#title").textContent = ["Camera roll", "Daily challenge", "Keep reading"][
    i
  ];
  dialog.showModal();
  const pending = document.createElement("p");
  pending.setAttribute("role", "status");
  pending.textContent = "Loading…";
  content.replaceChildren(pending);
  ideas[i]().then(
    (mount) => {
      // Closing or switching objects invalidates this particular request.
      if (!dialog.open || !pending.isConnected) return;
      pending.remove();
      cleanup = mount(content);
    },
    () => {
      pending.textContent = "Couldn’t load this. Close and try again.";
    },
  );
  dialog.scrollTop = 0;
  const rect = trigger.getBoundingClientRect();
  const offset = rect.top + rect.height / 2 - innerHeight / 2;
  if (motionOK())
    gsap.fromTo(
      dialog,
      {
        scale: 0.96,
        y: Math.max(-18, Math.min(18, offset * 0.1)),
        opacity: 0.25,
      },
      {
        scale: 1,
        y: 0,
        opacity: 1,
        duration: 0.23,
        ease: "power3.out",
        overwrite: true,
      },
    );
}
$("#close").onclick = () => dialog.close();
const backdrop = (e: MouseEvent) =>
  e.target === dialog &&
  (e.clientX < dialog.offsetLeft ||
    e.clientX > dialog.offsetLeft + dialog.offsetWidth ||
    e.clientY < dialog.getBoundingClientRect().top ||
    e.clientY > dialog.getBoundingClientRect().bottom);
dialog.onpointerdown = (e) => (outside = backdrop(e));
dialog.onclick = (e) => {
  if (outside && backdrop(e)) dialog.close();
};
dialog.onclose = () => {
  if (dialog.open) return;
  if (typeof cleanup === "function") cleanup();
  cleanup = null;
  content.replaceChildren();
  clear();
};
function setup() {
  buttons.forEach((button, i) => {
    const motion = button.querySelector(".motion")!;

    const preload = () => void ideas[i]().catch(() => {});
    button.addEventListener("pointerdown", preload, { once: true });
    button.addEventListener("focus", preload, { once: true });
    button.onpointerenter = (e) => {
      if (e.pointerType === "touch") return;
      advance(i);
      clearTimeout(timer);
      timer = setTimeout(() => {
        preload();
        reveal(i);
      }, 200);
    };
    button.onpointerleave = (e) => {
      if (e.pointerType === "touch") return;
      clearTimeout(timer);
      if (active === i && !button.matches(":focus-visible")) clear();
    };
    button.onfocus = () => {
      if (button.matches(":focus-visible")) reveal(i);
    };
    button.onblur = () => {
      if (active === i) clear();
    };
    button.onpointerdown = (event) => {
      if (event.pointerType === "touch") advance(i);
      if (motionOK()) move(motion, { scale: 0.93, y: 4 }, 0.07);
    };
    button.onpointerup =
      button.onpointercancel =
      button.onlostpointercapture =
        () => move(motion, { scale: 1, y: 0 }, 0.16);
    button.addEventListener("pointerleave", button.onpointerup);
    button.onclick = () => {
      clear();
      openIdea(i, button);
    };
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") clear();
  });
  window.addEventListener("resize", clear);
  window.addEventListener("blur", clear);
  const reset = () => buttons.forEach((b) => move(b, { x: 0, y: 0 }));
  stage.onpointerleave = reset;
  stage.onpointermove = (e) => {
    if (e.pointerType !== "mouse" || !motionOK() || dialog.open) return;
    buttons.forEach((b) => {
      const r = b.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2,
        dy = e.clientY - r.top - r.height / 2;
      const pull = Math.max(0, 1 - Math.hypot(dx, dy) / 150) * 0.07;
      if (pull || gsap.getProperty(b, "x") || gsap.getProperty(b, "y"))
        move(b, { x: dx * pull, y: dy * pull }, 0.19);
    });
  };
}

setup();
