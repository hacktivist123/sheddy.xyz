import "@/components/shared/loading.css";
import { showLoading } from "@/components/shared/loading";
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
let timer: ReturnType<typeof setTimeout>;
let photosOpen = false;
function clear() {
  clearTimeout(timer);
  if (photosOpen) spreadPhotos(false);
}
function spreadPhotos(on: boolean) {
  if (photosOpen === on || (on && (dialog.open || !motionOK()))) return;
  photosOpen = on;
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
let turn = 0;
let volume = 0;
let interacted = false;
const books = [...stage.querySelectorAll<HTMLElement>(".volumes > span")];

// The entrance owns the timing. Real input always takes over from the demo.
export function previewIcons(tl: gsap.core.Timeline) {
  const start = tl.duration();
  const available = () => !interacted && !dialog.open && motionOK();
  tl.call(() => {
    if (!available()) return;
    advance(1, 4);
  }, [], start);
  let at = start + 0.62;
  for (let i = 0; i < books.length; i++) {
    tl.call(() => {
      if (available()) advance(2);
    }, [], at);
    at += i === books.length - 2 ? 0.36 : 0.24;
  }
}

function advance(i: number, turns = 1) {
  if (!motionOK()) return;
  if (i === 1) {
    const cube = $(".cube");
    turn += turns;
    cube.style.setProperty("--spin", turns > 1 ? "0.8s" : "");
    cube.style.setProperty("--angle", -24 - 90 * turn + "deg");
  } else if (i === 2) {
    volume = (volume + 1) % books.length;
    books.forEach((book, j) => {
      const open = j === volume;
      book.toggleAttribute("data-open", open);
      // The spine and face occupy fixed slots. Move and scale the binding only.
      const shifted = j > 0 && j <= volume;
      move(
        book,
        {
          xPercent: shifted ? (-0.39 / 0.17) * 100 : 0,
          scaleX: (open ? 0.56 : 0.17) / (j === 0 ? 0.56 : 0.17),
          transformOrigin: "left",
        },
        0.28,
      );
      move(
        book.querySelector(".jacket")!,
        {
          x: 0,
          y: 0,
          xPercent: -50,
          yPercent: -50,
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
  showLoading(pending, "Loading " + $("#title").textContent);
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

    const preload = () => {
      if (i === 0) {
        void import("./CameraRoll/roll").then((m) => m.warmPhoto()).catch(() => {});
      } else {
        void ideas[i]().catch(() => {});
      }
    };
    button.addEventListener("pointerdown", preload, { once: true });
    button.addEventListener("focus", preload, { once: true });
    button.onpointerenter = (e) => {
      if (e.pointerType === "touch") return;
      interacted = true;
      advance(i);
      clearTimeout(timer);
      timer = setTimeout(() => {
        preload();
        if (i === 0) spreadPhotos(true);
      }, 200);
    };
    button.onpointerleave = (e) => {
      if (e.pointerType === "touch") return;
      clearTimeout(timer);
      if (i === 0 && !button.matches(":focus-visible")) spreadPhotos(false);
    };
    button.onfocus = () => {
      interacted = true;
      if (i === 0 && button.matches(":focus-visible")) spreadPhotos(true);
    };
    button.onblur = () => {
      if (i === 0) clear();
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
