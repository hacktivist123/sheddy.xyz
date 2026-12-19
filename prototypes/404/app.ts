// The standalone HTML supplies GSAP and the playlist before this script runs.
declare const playlist: typeof import("../../src/data/desk-playlist.json");
const $ = <E extends Element = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!;
const variants = [...document.querySelectorAll("template")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clack = new Audio("home/sounds/key.wav");
const destinations = [
  [
    [
      "Pullbase",
      "https://pullbase.io",
      "topics/building-pullbase-concurrency-with-go.webp",
    ],
    [
      "Cilium playground",
      "https://github.com/hacktivist123/cilium-playground",
      "work/cilium.svg",
    ],
  ],
  [
    [
      "AI agents that refuse to guess",
      "https://sheddy.xyz/blog/building-ai-agents-that-refuse-to-guess",
      "topics/building-ai-agents-that-refuse-to-guess.webp",
    ],
    [
      "Cloud native 101",
      "https://sheddy.xyz/blog/cloud-native-101",
      "topics/cloud-native-101.webp",
    ],
  ],
  [
    ["Kubernetes ingress", "https://youtu.be/mJOOu0C9TYQ", "home/reels/0.jpg"],
    ["Cilium Hubble", "https://youtu.be/kbYVykOzkgE", "home/reels/1.jpg"],
  ],
];
function clickSound() {
  if ($("#sound").ariaPressed === "true") {
    clack.currentTime = 0;
    clack.play().catch(() => {});
  }
}
$("#sound").onclick = (e) => {
  const el = e.currentTarget as HTMLButtonElement;
  el.ariaPressed = String(el.ariaPressed !== "true");
  clickSound();
};
const menuButton = $("#index");
menuButton.onclick = () =>
  (menuButton.ariaExpanded = String(menuButton.ariaExpanded !== "true"));
let dispose = () => {};
function mount(i: number) {
  dispose();
  $("#index").ariaExpanded = "false";
  stage.replaceChildren(variants[i].content.cloneNode(true));
  const audio = new Audio();

  const context = gsap.context(() => {
    if (i === 0) {
      let track = 0;
      const disc = $("#disc"),
        play = $("#play"),
        song = $("#song");
      const state = (playing: boolean) => {
        disc.ariaPressed = String(playing);
        disc.ariaLabel = play.textContent = playing
          ? "Pause mix"
          : "Play the mix";
      };
      function start() {
        if (!audio.src) audio.src = playlist.tracks[track].preview;
        song.textContent = "Loading preview…";
        play.textContent = "Cancel";
        audio.play().catch((e) => {
          if (e.name === "AbortError") return;
          state(false);
          song.innerHTML =
            '<a target="_blank" href="' +
            playlist.url +
            '">Open the mix on Spotify</a>';
        });
      }
      audio.onplaying = () => {
        state(true);
        $("#next").hidden = false;
        const t = playlist.tracks[track];
        song.textContent = t.title + " · " + t.artist;
      };
      audio.onpause = () => {
        state(false);
        if (song.textContent === "Loading preview…")
          song.textContent = "The page is gone. The playlist still works.";
      };
      disc.onclick = play.onclick = () =>
        audio.paused ? start() : audio.pause();
      audio.onended = $("#next").onclick = () => {
        track = (track + 1) % playlist.tracks.length;
        audio.src = playlist.tracks[track].preview;
        start();
      };
      if (!reduced.matches)
        gsap.from(disc, { rotation: -26, duration: 0.62, ease: "power3.out" });
    }
    if (i === 1) {
      const choices = destinations.flat();
      const url = choices[Math.floor(Math.random() * choices.length)][1];
      stage
        .querySelectorAll<HTMLAnchorElement>(".random")
        .forEach((el) => (el.href = url));
      stage.querySelectorAll("a").forEach(
        (el) =>
          (el.onclick = () => {
            clickSound();
            const key = el.matches(".random") ? $(".board .random") : $(".esc");
            key.classList.add("down");
            setTimeout(() => key.classList.remove("down"), 150);
          }),
      );
      if (!reduced.matches)
        gsap.from(".key", {
          y: -24,
          opacity: 0,
          stagger: 0.07,
          duration: 0.38,
          ease: "back.out(1.7)",
        });
    }
    if (i === 2) {
      const route = $<SVGPathElement>("#route"),
        runner = $("#runner"),
        counter = $(".km"),
        label = $(".here");
      // A fictional run. The return legs follow the same blocks, a few pixels apart.
      const fixes = [
        [346, 320],
        [349, 290],
        [350, 267],
        [351, 248],
        [355, 199],
        [355, 186],
        [359, 150],
        [360, 119],
        [364, 87],
        [363, 78],
        [359, 77],
        [347, 88],
        [313, 126],
        [295, 144],
        [259, 184],
        [249, 192],
        [220, 227],
        [196, 253],
        [195, 257],
        [201, 258],
        [247, 255],
        [307, 251],
        [352, 248],
        [399, 244],
        [417, 241],
        [447, 228],
        [459, 226],
        [461, 204],
        [463, 169],
        [465, 125],
        [469, 108],
        [493, 83],
        [504, 80],
        [556, 77],
        [586, 76],
        [617, 73],
        [630, 79],
        [654, 101],
        [659, 113],
        [661, 159],
        [663, 181],
        [664, 225],
        [666, 259],
        [662, 278],
        [634, 307],
        [625, 312],
        [569, 317],
        [526, 318],
        [503, 320],
        [495, 317],
        [465, 289],
        [458, 277],
        [459, 249],
        [459, 226],
        [456, 250],
        [456, 277],
        [462, 291],
        [494, 320],
        [504, 323],
        [564, 319],
        [627, 315],
        [638, 309],
        [665, 280],
        [679, 269],
        [694, 265],
        [720, 241],
        [731, 234],
        [784, 230],
        [827, 227],
        [870, 224],
        [929, 221],
        [935, 222],
        [932, 225],
        [871, 227],
        [830, 229],
        [784, 233],
        [734, 237],
        [728, 234],
        [737, 222],
        [775, 181],
        [801, 152],
        [823, 127],
        [852, 96],
        [873, 72],
        [878, 71],
        [879, 78],
        [877, 108],
        [876, 139],
        [873, 187],
        [871, 226],
        [870, 241],
        [869, 279],
        [866, 316],
      ];
      const line = "M" + fixes.map((point) => point.join(" ")).join(" L");
      route.setAttribute("d", line);
      $("#road").setAttribute("d", line);
      // Pace drops into a bend and recovers on the next straight.
      let distance = 0,
        elapsed = 0;
      const samples = fixes.map(([x, y], i) => {
        if (i) {
          const [px, py] = fixes[i - 1];
          const length = Math.hypot(x - px, y - py);
          const [nx, ny] = fixes[i + 1] ?? [x, y];
          const turn = Math.abs(
            Math.atan2(
              (x - px) * (ny - y) - (y - py) * (nx - x),
              (x - px) * (nx - x) + (y - py) * (ny - y),
            ),
          );
          distance += length;
          elapsed += length * (1 + 0.055 * Math.sin(distance / 97)) + turn * 6;
        }
        return { x, y, distance, elapsed };
      });
      const clock = { time: 0 };
      route.style.strokeDasharray = String(distance);
      function paint() {
        const time = Math.min(elapsed, clock.time);
        const i = samples.findIndex(
          (sample, index) => index > 0 && sample.elapsed >= time,
        );
        const a = samples[i - 1],
          b = samples[i];
        const t = (time - a.elapsed) / (b.elapsed - a.elapsed);
        const travelled = a.distance + t * (b.distance - a.distance);
        route.style.strokeDashoffset = String(distance - travelled);
        runner.setAttribute(
          "transform",
          "translate(" +
            (a.x + t * (b.x - a.x)) +
            " " +
            (a.y + t * (b.y - a.y)) +
            ")",
        );
        counter.textContent =
          ((4.04 * travelled) / distance).toFixed(2) + " km";
        label.style.opacity = clock.time >= elapsed - 0.01 ? "1" : "0";
      }
      function trace(time: number, seconds: number) {
        gsap.killTweensOf(clock);
        if (reduced.matches) {
          clock.time = elapsed;
          paint();
          return;
        }
        const duration = (seconds * Math.abs(time - clock.time)) / elapsed;
        gsap.to(clock, {
          time,
          duration,
          ease: "none",
          onUpdate: paint,
          onComplete: paint,
        });
      }
      function replayRun() {
        clock.time = 0;
        paint();
        trace(elapsed, 4.04);
      }
      const home = $(".home");
      home.onmouseenter = home.onfocus = () => trace(0, 2.1);
      home.onmouseleave = home.onblur = () => trace(elapsed, 2.7);
      $("#map").onclick = replayRun;
      replayRun();
      return () => gsap.killTweensOf(clock);
    }
    if (i === 3) {
      const turn = $("#turn"),
        form = $("form"),
        front = $("article");
      turn.onclick = $("#stamp").onclick = () => {
        const open = $(".flip").classList.toggle("open");
        front.inert = open;
        form.inert = !open;
        turn.textContent = open ? "Turn over" : "Send a postcard";
        if (open)
          $<HTMLTextAreaElement>("textarea").focus({ preventScroll: true });
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        const preview = !$<HTMLTextAreaElement>("textarea").readOnly;
        $<HTMLTextAreaElement>("textarea").readOnly = $<HTMLInputElement>(
          "input",
        ).readOnly = preview;
        $("form button").textContent = preview
          ? "Edit postcard"
          : "Preview postcard";
        $("form small").textContent = preview
          ? "Draft only. Nothing was sent."
          : "Local preview only. Nothing gets sent.";
      };
      if (!reduced.matches)
        gsap.from(".mark", {
          scale: 1.8,
          opacity: 0,
          delay: 0.16,
          duration: 0.23,
          ease: "back.out(2)",
        });
    }
    if (i === 4) {
      let set = 0;
      function deal() {
        $("#papers").innerHTML = destinations
          .map((rows, j) => {
            const [title, url, img] = rows[set];
            return (
              '<a class="file" target="_blank" href="' +
              url +
              '">' +
              ["Work", "Writing", "Talks"][j] +
              "<span>" +
              title +
              '</span><img alt="" src="' +
              img +
              '"></a>'
            );
          })
          .join("");
        if (!reduced.matches)
          gsap.from(".file", {
            y: 48,
            opacity: 0,
            duration: 0.38,
            stagger: 0.055,
            ease: "back.out(1.5)",
          });
      }
      $("#deal").onclick = () => {
        set = 1 - set;
        deal();
      };
      deal();
    }
  }, stage);
  dispose = () => {
    audio.onplaying = audio.onpause = audio.onended = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    context.revert();
  };
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("#index").ariaExpanded === "true") {
    $("#index").ariaExpanded = "false";
    return;
  }
  if (current === 1 && !e.repeat && ["Escape", "?"].includes(e.key))
    $(e.key === "Escape" ? ".esc" : ".board .random").click();
});

// Picker controls for the five templates above.
const stage = document.getElementById("stage")!;
const picker = document.querySelector<HTMLElement>(".proto-picker")!;
const highlight = picker.querySelector<HTMLElement>(".proto-picker-highlight")!;
const items = [
  ...picker.querySelectorAll<HTMLElement>(
    ".proto-picker-item:not(.proto-picker-replay)",
  ),
];
const replay = picker.querySelector(".proto-picker-replay");
let current = 0;

function moveHighlight() {
  const el = items[current];
  highlight.style.width = el.offsetWidth + "px";
  highlight.style.transform = `translateX(${el.offsetLeft}px)`;
}

function setActive(i: number) {
  if (i < 0 || i >= variants.length) return;
  current = i;
  items.forEach((el, j) => {
    el.toggleAttribute("data-active", j === i);
    if (j === i) el.setAttribute("aria-current", "true");
    else el.removeAttribute("aria-current");
  });
  moveHighlight();
  const url = new URL(location.href);
  url.searchParams.set("v", String(i + 1));
  try {
    history.replaceState(null, "", url);
  } catch {}
  mount(i);
}

items.forEach((el, i) => el.addEventListener("click", () => setActive(i)));
replay?.addEventListener("click", () => mount(current));
window.addEventListener("resize", moveHighlight);

document.addEventListener("keydown", (e) => {
  if (
    !(e.target instanceof HTMLElement) ||
    /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) ||
    e.target.isContentEditable
  )
    return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const num = parseInt(e.key, 10);
  if (num >= 1 && num <= variants.length) setActive(num - 1);
  else if (e.key === "ArrowRight") setActive((current + 1) % variants.length);
  else if (e.key === "ArrowLeft")
    setActive((current - 1 + variants.length) % variants.length);
  else if (e.key === "r" || e.key === "R") mount(current);
});

const requested = parseInt(
  new URLSearchParams(location.search).get("v") ?? "1",
  10,
);
setActive(requested >= 1 && requested <= variants.length ? requested - 1 : 0);
// Enable the slide only after first paint, so load doesn't animate.
requestAnimationFrame(() =>
  requestAnimationFrame(() => picker.setAttribute("data-ready", "")),
);
