import { gsap } from "gsap";

const map = document.querySelector<HTMLButtonElement>("#map")!;
const route = map.querySelector<SVGPolylineElement>("#route")!;
const runner = map.querySelector<SVGGElement>("#runner")!;
const counter = document.querySelector<HTMLElement>(".detour .km")!;
const label = map.querySelector<HTMLElement>(".here")!;
const home = document.querySelector<HTMLAnchorElement>(".detour .home")!;

gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  const length = route.getTotalLength();
  const progress = { distance: 0 };
  const points = Array.from(route.points);
  const run = gsap.timeline({
    paused: true,
    onUpdate() {
      const { distance } = progress;
      const { x, y } = route.getPointAtLength(distance);
      runner.setAttribute("transform", `translate(${x} ${y})`);
      route.style.strokeDashoffset = String(length - distance);
      counter.textContent = `${((4.04 * distance) / length).toFixed(2)} km`;
      label.style.opacity = distance >= length - 0.01 ? "1" : "0";
    },
  });

  // Add time at turns without adding distance. Reverse uses the same splits.
  let distance = 0;
  for (let i = 1; i < points.length; i++) {
    const { x, y } = points[i];
    const dx = x - points[i - 1].x,
      dy = y - points[i - 1].y;
    const next = points[i + 1] ?? points[i];
    const nx = next.x - x,
      ny = next.y - y;
    const turn = Math.abs(Math.atan2(dx * ny - dy * nx, dx * nx + dy * ny));
    const segment = Math.hypot(dx, dy);
    distance += segment;
    run.to(progress, {
      distance: i === points.length - 1 ? length : distance,
      duration: segment * (1 + 0.055 * Math.sin(distance / 97)) + turn * 6,
      ease: "none",
    });
  }
  const replay = () => run.timeScale(run.duration() / 4.04).restart();
  const rewind = () => run.timeScale(run.duration() / 2.1).reverse();
  const resume = () => run.timeScale(run.duration() / 2.7).play();
  const events = new AbortController();
  const { signal } = events;
  map.disabled = false;
  route.style.strokeDasharray = String(length);
  map.addEventListener("click", replay, { signal });
  home.addEventListener("mouseenter", rewind, { signal });
  home.addEventListener("mouseleave", resume, { signal });
  home.addEventListener("focus", rewind, { signal });
  home.addEventListener("blur", resume, { signal });
  replay();

  return () => {
    events.abort();
    map.disabled = true;
    route.style.removeProperty("stroke-dasharray");
    route.style.removeProperty("stroke-dashoffset");
    runner.setAttribute("transform", "translate(866 316)");
    counter.textContent = "4.04 km";
    label.style.removeProperty("opacity");
  };
});
