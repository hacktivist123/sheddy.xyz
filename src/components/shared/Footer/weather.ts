import { gsap } from "gsap";

const url =
  "https://api.open-meteo.com/v1/forecast?latitude=53.4808&longitude=-2.2426&current=temperature_2m,weather_code";
const interval = 15 * 60 * 1000;
const cloud = "M4 16a3.5 3.5 0 0 1 1-7 6 6 0 0 1 11.7-1A4 4 0 1 1 19 16Z";

function condition(code: number) {
  if (code <= 1) return "Clear";
  if (code <= 3) return "Cloudy";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "Snow";
  return code >= 95 ? "Thunderstorms" : "Rain";
}

function sky(kind: string) {
  if (kind === "Clear") return "";
  if (kind === "Fog")
    return '<path stroke="var(--lit)" stroke-width="18" stroke-linecap="round" opacity=".48" d="M40 62h360m85 4h225m70 8h440M160 103h400m60 4h580"/>';
  return [
    [90, 58, 1],
    [385, 80, 0.7],
    [703, 68, 1.15],
    [1090, 43, 0.8],
  ]
    .map(
      ([x, y, s]) =>
        `<path transform="translate(${x} ${y}) scale(${s})" fill="var(--far)" opacity=".86" d="M0 0a22 22 0 0 1 38-16 37 37 0 0 1 72 4 26 26 0 0 1 46 12Z"/>`,
    )
    .join("");
}

// Two identical rows let a single transform loop without moving each drop.
function drops(snow: boolean, light: boolean) {
  const marks = Array.from({ length: light ? 48 : 115 }, (_, i) => {
    const x = (i * 419) % 1320,
      y = (i * 137) % 300;
    return snow ? `M${x} ${y}h.1` : `M${x} ${y}l-1 ${light ? 4 : 8}`;
  }).join("");
  return `<g stroke="var(--lit)" stroke-linecap="round" opacity=".65" stroke-width="${snow ? 4 : 1.6}"><path d="${marks}"/><path transform="translate(0 -300)" d="${marks}"/></g>`;
}

export function manchesterWeather(root: ShadowRoot, reduced: MediaQueryList) {
  const link = root.querySelector<HTMLElement>("#weather")!;
  const layers = <E extends Element = HTMLElement>(selector: string) => [
    ...root.querySelectorAll<E>(selector),
  ];
  const skyLayers = layers(".sky-weather");
  const rainLayers = layers(".precipitation");
  let motion: gsap.core.Timeline | null,
    active = false,
    next = 0,
    loading = false;

  function render(
    data: { temperature_2m: number; weather_code: number } | null,
  ) {
    motion?.kill();
    link.hidden = !data;
    const kind = data ? condition(data.weather_code) : "Clear";
    const snow = kind === "Snow";
    const wet = snow || ["Rain", "Drizzle", "Thunderstorms"].includes(kind);
    if (data) {
      const temp = Math.round(data.temperature_2m) + "°C";
      const label = `Manchester · ${kind}, ${temp} · Open-Meteo`;
      link.title = label;
      link.setAttribute("aria-label", label);
      const icon =
        kind === "Clear"
          ? '<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1"/>'
          : `<path d="${kind === "Fog" ? "M3 7h18M6 12h14M2 17h15" : cloud}${wet ? "M7 19l-1 2m6-2-1 2m6-2-1 2" : ""}"/>`;
      link.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${icon}</svg>${temp}`;
    }
    const clouds = sky(kind);
    for (const el of layers(".celestial"))
      el.style.opacity = clouds ? ".46" : "1";
    for (const el of skyLayers) el.innerHTML = clouds;
    const marks = wet ? drops(snow, kind === "Drizzle") : "";
    for (const el of rainLayers) el.innerHTML = marks;
    if (!clouds) {
      motion = null;
      return;
    }
    motion = gsap.timeline({ paused: true, repeat: -1 });
    motion.fromTo(
      skyLayers,
      { x: -14 },
      { x: 14, duration: 18, yoyo: true, repeat: 1, ease: "sine.inOut" },
      0,
    );
    if (wet)
      motion.fromTo(
        rainLayers,
        { y: 0 },
        {
          y: 300,
          ease: "none",
          duration: snow ? 9 : 1.5,
          repeat: snow ? 3 : 23,
        },
        0,
      );
    motion.paused(!active || reduced.matches);
  }

  async function load() {
    loading = true;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) throw new Error();
      const { current } = await response.json();
      if (
        !Number.isFinite(current?.temperature_2m) ||
        !Number.isInteger(current.weather_code)
      )
        throw new Error();
      render(current);
      next = Date.now() + interval;
    } catch {
      render(null);
      next = Date.now() + 60000;
    } finally {
      loading = false;
    }
  }
  return (playing: boolean, inView: boolean) => {
    active = playing;
    motion?.paused(!playing || reduced.matches);
    if (inView && !loading && Date.now() >= next) load();
  };
}
