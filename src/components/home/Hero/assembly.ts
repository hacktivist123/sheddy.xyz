import { gsap } from "gsap";
import { previewIcons } from "./hero";
function assembly(tl: gsap.core.Timeline) {
  const pieces = document.querySelectorAll("#stage .object .motion");
  const phrases = document.querySelectorAll(
    "#stage h1 .line > span:not(.line)",
  );
  const unit = Math.min(innerWidth * 0.19, 94);
  pieces.forEach((el, i) => {
    const rect = el.getBoundingClientRect();
    const x = innerWidth / 2 - rect.left - rect.width / 2;
    const y = innerHeight * 0.46 - rect.top - rect.height / 2;
    const size = unit / rect.height;
    const dx = [-0.9, 0, 0.86][i] * unit;
    const dy = [0.05, -0.19, 0.09][i] * unit;
    const turn = [-16, 12, 9][i];
    tl.fromTo(
      el,
      {
        x: x + dx * 0.4,
        y: y + dy + 12,
        scale: size * 0.58,
        rotation: turn * 1.8,
        opacity: 0,
      },
      {
        x: x + dx,
        y: y + dy,
        scale: size,
        rotation: turn,
        opacity: 1,
        duration: 0.39,
        ease: "back.out(1.55)",
      },
      [0, 0.05, 0.085][i],
    );
    tl.to(
      el,
      {
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        duration: 0.68,
        ease: "power3.inOut",
      },
      [0.4, 0.435, 0.475][i],
    );
  });
  tl.fromTo(
    phrases,
    {
      opacity: 0,
      y: 18,
      x: (i: number) => (i % 2 ? 18 : -18),
      rotation: (i: number) => (i % 2 ? 2 : -2),
    },
    {
      opacity: 1,
      x: 0,
      y: 0,
      rotation: 0,
      duration: 0.44,
      stagger: 0.036,
      ease: "power3.out",
    },
    0.68,
  );
  tl.fromTo(
    ".mast,#selected,#writing,#talks,#rotation,#manchester",
    { opacity: 0 },
    { opacity: 1, duration: 0.36 },
    0.78,
  );
  tl.from(
    ".credit-note",
    { opacity: 0, y: 5, duration: 0.22, ease: "power2.out" },
    0.9,
  );
  // Normalized paths keep both arrow shapes in sync at every breakpoint.
  tl.fromTo(
    ".credit-note path",
    { attr: { "stroke-dasharray": 1, "stroke-dashoffset": 1 } },
    {
      attr: { "stroke-dashoffset": 0 },
      duration: (i: number) => (i % 2 ? 0.09 : 0.27),
      ease: "power1.inOut",
      stagger: (i: number) => (i % 2 ? 0.25 : 0),
    },
    1,
  );
  tl.from(
    ".credits .company",
    {
      opacity: 0,
      y: -20,
      scale: 0.86,
      rotation: (i: number) => (i % 2 ? 3 : -3),
      duration: 0.34,
      stagger: 0.055,
      ease: "back.out(1.25)",
    },
    1.33,
  );
}

export function enter() {
  const html = document.documentElement;
  if (!html.hasAttribute("data-assembly")) return;
  delete html.dataset.assembly;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.matches || scrollY > 0 || document.hidden) return;
  const events = new AbortController();
  const tl = gsap.timeline({ paused: true, onComplete: finish });
  function finish() {
    events.abort();
    tl.revert();
  }
  for (const event of [
    "pointerdown",
    "wheel",
    "keydown",
    "resize",
    "pagehide",
  ]) {
    window.addEventListener(event, finish, {
      signal: events.signal,
      passive: true,
      capture: true,
    });
  }
  reduce.addEventListener("change", finish, { signal: events.signal });
  document.addEventListener("visibilitychange", finish, { signal: events.signal });
  assembly(tl);
  previewIcons(tl);
  tl.play();
  try {
    sessionStorage.setItem("sheddy.assembled", "1");
  } catch {}
}
