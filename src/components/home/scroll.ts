import { gsap } from "gsap";

export const mobileQuery = "(max-width: 768px), (pointer: coarse)";

// Use browser-driven progress on touch screens. Fall back to GSAP on
// browsers without view timelines, and for the desktop choreography.
export function scrollFlow(setTramReady: (ready: boolean) => void) {
  gsap.matchMedia().add({
    all: "all",
    mobile: mobileQuery,
    reduce: "(prefers-reduced-motion: reduce)",
  }, ({ conditions = {} }) => {
    const { mobile, reduce } = conditions;
    const native = mobile && CSS.supports("animation-timeline: view()") &&
      CSS.supports("animation-range: entry 90%");
    setTramReady(reduce);
    if (reduce) return;
    const release = mobile ? mobilePostcard(setTramReady) : undefined;
    if (native) return release;

    let active = true;
    let stop: (() => void) | undefined;
    import("./motion").then(({ scrollEffects }) => {
      if (active) stop = scrollEffects(setTramReady, mobile);
    }).catch(() => { if (active) setTramReady(true); });
    return () => {
      active = false;
      stop?.();
      release?.();
    };
  });
}

// The canvas already paints above the postcard. Let the browser uncover
// it with sticky positioning, without animating a second scroll offset.
function mobilePostcard(setTramReady: (ready: boolean) => void) {
  const host = document.querySelector<HTMLElement>("#manchester")!;
  const canvas = document.querySelector<HTMLElement>(".canvas")!;
  const shadow = host.shadowRoot!;
  let sky: IntersectionObserver | undefined;
  const size = new ResizeObserver(([entry]) => {
    const height = entry.borderBoxSize[0].blockSize;
    host.style.setProperty("--postcard-height", height + "px");
    // The skyline is behind the canvas until its lower edge clears it.
    sky?.disconnect();
    sky = new IntersectionObserver(([edge]) => setTramReady(!edge.isIntersecting), {
      rootMargin: `0px 0px -${Math.min(height * 0.78, innerHeight * 0.8)}px 0px`,
    });
    sky.observe(canvas);
  });
  size.observe(host);
  function revealFocus({ target }: Event) {
    if (!(target instanceof Element) || !target.matches(":focus-visible")) return;
    const top = target.getBoundingClientRect().top;
    const covered = canvas.getBoundingClientRect().bottom + 48 - top;
    if (covered > 0) window.scrollBy({ top: covered, behavior: "instant" });
  }
  shadow.addEventListener("focusin", revealFocus);
  return () => {
    shadow.removeEventListener("focusin", revealFocus);
    size.disconnect();
    sky?.disconnect();
    host.style.removeProperty("--postcard-height");
  };
}
