import { gsap } from "gsap";

// The runner follows the actual SVG path. Both ends of a lap land at the
// starting marker, so the print still matches the static artwork at rest.
export function rotation() {
  const track = document.querySelector<SVGRectElement>(".sleeve rect:nth-of-type(4)")!;
  const runner = document.querySelector<SVGElement>("#runner")!;
  const disc = document.querySelector<SVGElement>("#record")!;
  const length = track.getTotalLength();
  const lap = { progress: 0 };
  const setX = gsap.quickSetter(runner, "x", "px");
  const setY = gsap.quickSetter(runner, "y", "px");
  const hover = { degrees: 0 };
  const turn = gsap.quickSetter(disc, "rotation", "deg");
  gsap.set(disc, { svgOrigin: "390 150" });
  const rotate = () => turn((lap.progress - 1) * 165 + hover.degrees);
  gsap.to(lap, {
    progress: 1,
    ease: "none",
    scrollTrigger: {
      trigger: ".sleeve",
      start: "top 94%",
      end: "bottom 70%",
      scrub: 0.32,
    },
    onUpdate() {
      const point = track.getPointAtLength(
        (109 + length * lap.progress) % length,
      );
      setX(point.x - 259);
      setY(point.y - 38);
      rotate();
    },
  });
  const sleeve = document.querySelector(".sleeve a")!;
  const spin = gsap.to(hover, {
    degrees: 360,
    repeat: -1,
    paused: true,
    duration: 3,
    ease: "none",
    onUpdate: rotate,
  });
  const events = new AbortController();
  for (const event of ["pointerenter", "focus", "pointerleave", "blur"]) {
    sleeve.addEventListener(
      event,
      (e) => {
        if (e instanceof PointerEvent && e.pointerType === "touch") return;
        if (event === "pointerenter" || event === "focus") spin.play();
        else spin.pause();
      },
      { signal: events.signal },
    );
  }
  return () => {
    events.abort();
    runner.style.removeProperty("transform");
    runner.removeAttribute("transform");
  };
}
