import { talks } from "@/data/reels";
import { previewWave } from "@/components/shared/TalkPlayer/wave";
import { loadPostcard } from "@/components/shared/Footer/load-postcard";
import { gsap } from "gsap";
import { motionOK, saveData } from "@/lib/motion";

const page = document.querySelector<HTMLElement>(".talk-page")!;
const get = <E extends Element = HTMLElement>(selector: string) =>
  page.querySelector<E>(selector)!;
get(".invite").onclick = async () => (await loadPostcard()).openForm();

const picks = [...page.querySelectorAll<HTMLElement>(".pick")];
const posters = [...page.querySelectorAll<HTMLElement>(".poster")];

if (posters.length) {
  let active = 0;
  let visible = false;
  let paused = !motionOK() || saveData();
  let muted = true;
  const screen = get(".screen");
  const video = () => posters[active].querySelector("video")!;

  function update() {
    const current = video();
    picks.forEach((pick, index) => {
      const playing = index === active && !current.paused;
      pick.classList.toggle("playing", playing);
      pick.setAttribute("aria-current", String(index === active));
      pick.setAttribute(
        "aria-description",
        posters[index].querySelector("video")!.error
          ? "Show details"
          : playing ? "Pause preview" : "Play preview",
      );
    });
    const audio = posters[active].querySelector<HTMLElement>(".audio")!;
    audio.setAttribute("aria-pressed", String(!muted));
    audio.setAttribute("aria-label", muted ? "Unmute preview" : "Mute preview");
  }
  function sync() {
    const current = video();
    if (!visible || document.hidden) muted = true;
    current.muted = muted;
    if (visible && !document.hidden && !paused && !current.error) {
      if (!current.src) current.src = current.dataset.src!;
      current.play().catch(update);
    } else current.pause();
    update();
  }
  picks.forEach((pick, index) => {
    const clip = posters[index].querySelector("video")!;
    const wave = previewWave();
    wave.draw(talks[index].voice);
    posters[index].append(wave.svg);
    let frame = 0;
    function progress() {
      cancelAnimationFrame(frame);
      if (clip.paused || clip.error || index !== active) return;
      wave.progress(clip);
      frame = requestAnimationFrame(progress);
    }
    clip.addEventListener("playing", progress);
    const thumb = pick.querySelector("img")!;
    const hideBrokenThumbnail = () => { thumb.style.visibility = "hidden"; };
    thumb.addEventListener("error", hideBrokenThumbnail, { once: true });
    if (thumb.complete && !thumb.naturalWidth) hideBrokenThumbnail();
    clip.addEventListener("error", () => {
      wave.svg.remove();
      posters[index].querySelector<HTMLElement>(".unavailable")!.hidden = false;
      posters[index].querySelector<HTMLElement>(".audio")!.hidden = true;
      pick.querySelector<HTMLElement>(".circle")!.hidden = true;
      pick.querySelector("small")!.textContent = "Preview unavailable";
      update();
    });
    for (const event of ["play", "pause"])
      clip.addEventListener(event, update);
    pick.onclick = () => {
      if (index === active) paused = !video().paused;
      else {
        video().pause();
        video().muted = muted = true;
        posters[active].hidden = true;
        active = index;
        paused = false;
        posters[active].hidden = false;
        if (motionOK())
          gsap.fromTo(
            posters[active],
            { opacity: 0.5, scale: 1.025 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.27,
              ease: "power2.out",
              overwrite: true,
            },
          );
        get(".picks-heading .meta").textContent = [index + 1, picks.length]
          .map((n) => String(n).padStart(2, "0"))
          .join(" / ");
      }
      const audio = posters[active].querySelector<HTMLElement>(".audio")!;
      const { top, bottom } = audio.getBoundingClientRect();
      const viewport = document.documentElement.clientHeight;
      if (!paused && (!visible || top < 0 || bottom > viewport))
        screen.scrollIntoView({
          block: screen.clientHeight > viewport ? "start" : "center",
          behavior: motionOK() ? "smooth" : "instant",
        });
      sync();
    };
  });
  for (const poster of posters) {
    poster.querySelector<HTMLElement>(".audio")!.onclick = () => {
      muted = !muted;
      paused = false;
      sync();
    };
  }
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.25;
      sync();
    },
    { threshold: [0, 0.25] },
  ).observe(screen);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => video().pause());
  window.addEventListener("pageshow", sync);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
    "change",
    () => {
      if (!motionOK()) {
        paused = true;
        sync();
      }
    },
  );
  update();
}

const filters = [
  ...page.querySelectorAll<HTMLButtonElement>(".filters button"),
];
const entries = [...page.querySelectorAll<HTMLAnchorElement>(".entries a")];
const query = get<HTMLInputElement>(".search input");
const more = get(".more");
let kind = "all";
let expanded = false;
function filter() {
  const words = query.value.toLowerCase().trim().split(/\s+/);
  const matches = entries.filter(
    (entry) =>
      (kind === "all" || kind === entry.dataset.kind) &&
      words.every(
        (word) =>
          entry.dataset.search!.includes(word) ||
          entry.textContent.toLowerCase().includes(word),
      ),
  );
  const visible = expanded
    ? matches
    : matches.filter((entry) => entry.dataset.pick !== "yes").slice(0, 3);
  for (const entry of entries) entry.hidden = !visible.includes(entry);
  more.hidden = matches.length === visible.length;
  get('.recordings [role="status"]').textContent = !entries.length
    ? "No recordings yet."
    : !matches.length
      ? "No matches. Try another topic or format."
      : !visible.length
        ? "Matching recordings are in My picks for you."
        : "";
}
filters.forEach((button) => {
  button.onclick = () => {
    kind = button.dataset.kind!;
    filters.forEach((b) =>
      b.setAttribute("aria-pressed", String(b === button)),
    );
    filter();
  };
});
query.oninput = filter;
query.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !query.value) query.blur();
});
more.onclick = () => {
  const previous = entries.filter((a) => !a.hidden);
  expanded = true;
  filter();
  entries.find((a) => !a.hidden && !previous.includes(a))?.focus();
};
filter();
