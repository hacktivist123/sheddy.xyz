import { readAlong } from "./read-along";
import { sourcePreview } from "./source-preview";
const $ = <E extends Element = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!;
const links = [
  ...document.querySelectorAll<HTMLAnchorElement>(".reader nav a"),
];
const chapters = $<HTMLSelectElement>(".chapters");
const headings = links.map((a) => document.getElementById(a.hash.slice(1))!);
let active = -1;
function markSection() {
  const atEnd =
    window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const index = atEnd
    ? headings.length - 1
    : headings.findLastIndex((h) => h.getBoundingClientRect().top <= 85);
  $<HTMLProgressElement>("#progress").value =
    window.scrollY /
    Math.max(1, document.documentElement.scrollHeight - innerHeight);
  if (index === active) return;
  links[active]?.removeAttribute("aria-current");
  active = index;
  chapters.selectedIndex = Math.max(0, index);
  const rail = $(".reader aside");
  if (index < 1) {
    rail.scrollTop = 0;
    return;
  }
  const link = links[index];
  link.setAttribute("aria-current", "location");
  if (
    link.offsetTop + link.offsetHeight > rail.scrollTop + rail.clientHeight ||
    link.offsetTop < rail.scrollTop + $(".reading-tools").offsetHeight
  )
    rail.scrollTop = link.offsetTop - rail.clientHeight / 2;
}
chapters.onchange = () => {
  const target = document.getElementById(chapters.value);
  if (!target) return;
  history.pushState(null, "", "#" + target.id);
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: "instant" });
  markSection();
};
window.addEventListener("scroll", markSection, { passive: true });
window.addEventListener("resize", markSection);
markSection();

function listen() {
  const synth = window.speechSynthesis;
  const audio = document.querySelector<HTMLAudioElement>("#narration");
  if (!audio && (!synth || !window.SpeechSynthesisUtterance)) return;
  const play = $("#play"),
    toggle = $("#reading-toggle"),
    seek = $<HTMLInputElement>("#seek"),
    voice = $("#voices"),
    speed = $("#rates"),
    volume = $<HTMLInputElement>("#volume");
  const sentences = [
    ...document.querySelectorAll<HTMLElement>(".prose p,.prose li,.prose h2"),
  ]
    .filter((node) => !node.closest("li") || node.matches("li"))
    .flatMap((node) => node.innerText.trim().split(/(?<=[.!?])\s+/))
    .filter(Boolean);
  if (!sentences.length) return;
  const highlight = readAlong(audio, sentences);
  const bars = Array.from({ length: 64 }, (_, i) => {
    const bar = document.createElement("span");
    const sample = sentences[Math.floor((i * sentences.length) / 64)];
    bar.style.height = Math.min(36, 6 + sample.length / 5) + "px";
    $(".wave").append(bar);
    return bar;
  });
  player.hidden = false;
  seek.max = String(audio ? 1000 : sentences.length - 1);
  let current: HTMLAudioElement | SpeechSynthesisUtterance | null = null,
    started = false,
    above = false;
  function updateToggle() {
    toggle.hidden = !(started && above);
    toggle.classList.toggle("playing", !!current);
    const label = current ? "Pause" : "Resume";
    if (toggle.lastElementChild!.textContent !== label)
      toggle.lastElementChild!.textContent = label;
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      above = entry.boundingClientRect.top < 0 && entry.intersectionRatio < 0.5;
      updateToggle();
    },
    { threshold: 0.5 },
  );
  observer.observe(play);
  toggle.onclick = () => play.click();
  function display() {
    const index = Math.floor(
      (seek.valueAsNumber / (Number(seek.max) + 1)) * bars.length,
    );
    bars.forEach(
      (bar, i) =>
        (bar.className = i < index ? "played" : i === index ? "now" : ""),
    );
    seek.setAttribute(
      "aria-valuetext",
      audio
        ? Math.round(seek.valueAsNumber / 10) + "%"
        : sentences[seek.valueAsNumber],
    );
    play.classList.toggle("playing", !!current);
    play.setAttribute("aria-label", current ? "Pause article" : "Play article");
    if (current) started = true;
    updateToggle();
  }
  let selected = "",
    rate = 1;
  function voices() {
    const options = audio
      ? [{ name: "Sheddy", voiceURI: "" }]
      : [
          { name: "System default", voiceURI: "" },
          ...synth.getVoices().filter((v) => v.lang.startsWith("en")),
        ];
    voice.replaceChildren();
    for (const v of options) {
      const button = document.createElement("button");
      button.textContent = v.name;
      button.dataset.initial = audio || v.voiceURI ? v.name[0] : "♪";
      button.setAttribute("aria-pressed", String(v.voiceURI === selected));
      button.onclick = () => {
        if (audio) return;
        selected = v.voiceURI;
        for (const option of voice.children)
          option.setAttribute("aria-pressed", String(option === button));
        if (current) speak();
      };
      voice.append(button);
    }
  }
  voices();
  if (audio) {
    audio.volume = volume.valueAsNumber;
    audio.onplaying = () => document.dispatchEvent(new Event("article:playing"));
    audio.onplay = () => {
      current = audio;
      display();
    };
    audio.onpause = () => {
      current = null;
      display();
    };
    audio.ontimeupdate = () => {
      if (!audio.duration) return;
      seek.valueAsNumber = (audio.currentTime / audio.duration) * 1000;
      display();
    };
    audio.onended = () => {
      started = false;
      seek.valueAsNumber = 0;
      display();
    };
  } else synth.addEventListener("voiceschanged", voices);
  function stop() {
    highlight?.stop();
    current = null;
    if (audio) audio.pause();
    else synth.cancel();
    display();
  }
  function speak() {
    if (current) stop();
    $("#notice").textContent = "";
    if (audio) {
      audio.play().catch((error) => {
        if (error.name === "AbortError") return;
        stop();
        $("#notice").textContent = "The recording couldn’t play. Try again.";
      });
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      sentences[seek.valueAsNumber],
    );
    current = utterance;
    highlight?.track?.(utterance, seek.valueAsNumber);
    utterance.lang = "en-GB";
    utterance.voice =
      synth.getVoices().find((v) => v.voiceURI === selected) || null;
    utterance.rate = rate;
    utterance.volume = volume.valueAsNumber;
    utterance.onstart = () => document.dispatchEvent(new Event("article:playing"));
    utterance.onend = () => {
      if (current !== utterance) return;
      current = null;
      if (seek.valueAsNumber === sentences.length - 1) {
        highlight?.stop();
        started = false;
        seek.valueAsNumber = 0;
        display();
        return;
      }
      seek.stepUp();
      speak();
    };
    utterance.onerror = () => {
      if (current !== utterance) return;
      highlight?.stop();
      current = null;
      display();
      $("#notice").textContent =
        "This voice couldn’t play. Try another device voice.";
    };
    display();
    synth.speak(utterance);
  }
  play.onclick = () => {
    if (!current) return speak();
    highlight?.returnToWord();
    if (audio) audio.pause();
    else {
      highlight?.pause?.(seek.valueAsNumber);
      current = null;
      synth.cancel();
      display();
    }
  };
  seek.oninput = display;
  seek.onchange = () => {
    if (audio) {
      const fraction = seek.valueAsNumber / 1000;
      const jump = () => {
        audio.currentTime = audio.duration * fraction;
      };
      if (audio.readyState) jump();
      else {
        audio.onloadedmetadata = jump;
        audio.preload = "metadata";
      }
    } else if (current) speak();
    else highlight?.seek?.(seek.valueAsNumber);
  };
  for (const button of speed.querySelectorAll("button"))
    button.onclick = () => {
      rate = Number(button.value);
      for (const option of speed.children)
        option.setAttribute("aria-pressed", String(option === button));
      $("#settings span").textContent = $("#speed-text").textContent = rate + "×";
      $("#settings").setAttribute("aria-label", rate + "×, voice and playback settings");
      if (audio) audio.playbackRate = rate;
      else if (current) speak();
    };
  volume.oninput = () => {
    if (audio) audio.volume = volume.valueAsNumber;
    $("#volume-text").textContent =
      Math.round(volume.valueAsNumber * 100) + "%";
  };
  volume.onchange = () => {
    if (!audio && current) speak();
  };
  window.addEventListener("pagehide", stop);
  display();
}
const player = $(".player");
listen();
delete player.dataset.pending;

const body = document.body;
const panel = $("#voice-panel");
function placePanel() {
  if (!panel.matches(":popover-open")) return;
  const rect = $("#settings").getBoundingClientRect();
  const w = panel.offsetWidth,
    h = panel.offsetHeight;
  const view = body.dataset.view;
  let x = rect.right - w,
    y = rect.bottom + 10;
  if (view === "1") x = rect.right + 18;
  if (view === "3") {
    x = player.getBoundingClientRect().right - w;
    y = player.getBoundingClientRect().bottom + 10;
  }
  if (view === "4") {
    x = player.getBoundingClientRect().left;
    if (y + h > innerHeight - 10 && rect.top > h + 20) y = rect.top - h - 12;
  }
  if (view === "5") {
    x = (innerWidth - w) / 2;
    y = rect.top - h - 22;
  }
  if (view === "2") {
    x = (innerWidth - w) / 2;
    y = (innerHeight - h) / 2;
  }
  if (innerWidth <= 650) {
    x = (innerWidth - w) / 2;
    y = innerHeight - h - 10;
  }
  panel.style.left = Math.max(10, Math.min(innerWidth - w - 10, x)) + "px";
  panel.style.top = Math.max(10, Math.min(innerHeight - h - 10, y)) + "px";
}
panel.addEventListener("toggle", placePanel);
new ResizeObserver(placePanel).observe(panel);
window.addEventListener("resize", placePanel);
window.addEventListener("scroll", placePanel, { passive: true });

const sources = document.querySelectorAll<HTMLAnchorElement>(".prose a[href]");
let number = 0;
for (const link of sources) {
  const text = link.textContent.trim();
  if (
    !text ||
    link.querySelector<HTMLElement>("img,svg") ||
    !["https:", "http:"].includes(link.protocol) ||
    link.origin === location.origin ||
    /^(www\.)?sheddy\.xyz$/.test(link.hostname)
  )
    continue;
  const domain =
    link.hostname === "developer.mozilla.org"
      ? "MDN"
      : link.hostname === "git-scm.com"
        ? "Git"
        : link.hostname.replace(/^www\./, "");
  const description = link.title || text;
  link.removeAttribute("title");
  link.classList.add("source");
  if (text.length <= 3) link.classList.add("short-source");
  link.dataset.number = String(++number);
  link.dataset.domain = domain;
  sourcePreview(link, description);
  if ($("#compare")) {
    const note = document.createElement("a");
    note.className = "citation";
    note.href = link.href;
    note.textContent =
      String(number).padStart(2, "0") + "　" + domain + "　/　" + description;
    link.closest("ul,p")?.after(note);
  }
}
