import { gsap } from "gsap";
import type { DeskViewer } from "../Viewer/viewer";

export function musicPlayer(
  panel: HTMLElement,
  viewer: () => DeskViewer | undefined,
  reduced: MediaQueryList,
) {
  const $ = <E extends Element = HTMLElement>(s: string) =>
    panel.querySelector<E>(s)!;
  const projection = $(".projection"),
    card = $(".glass"),
    canvas = $<HTMLCanvasElement>("canvas"),
    seek = $<HTMLInputElement>(".glass input"),
    toggle = $(".toggle");
  const tracks = JSON.parse(card.dataset.tracks!) as {
    title: string;
    artist: string;
    preview: string;
  }[];
  let index = 0,
    audio: HTMLAudioElement;
  function state() {
    const playing = !audio.paused;
    toggle.setAttribute("aria-label", playing ? "Pause" : "Play");
    $<SVGPathElement>(".toggle path").setAttribute(
      "d",
      playing ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M6 3l15 9-15 9z",
    );
    panel.classList.toggle("sounding", playing);
  }
  function play() {
    const src = audio.src;
    audio.play().catch((error) => {
      if (src !== audio.src || projection.hidden || error.name === "AbortError")
        return;
      state();
      $(".song small").textContent =
        error.name === "NotAllowedError"
          ? "Press play to listen"
          : "Preview unavailable · Try next";
    });
  }
  function select(n: number) {
    index = (n + tracks.length) % tracks.length;
    const track = tracks[index];
    $(".song strong").textContent = track.title;
    $(".song strong").title = track.title;
    $(".song small").textContent = track.artist;
    $(".count").textContent = index + 1 + " / " + tracks.length;
    audio.src = track.preview;
    progress();
    play();
  }
  function progress() {
    const seconds = Math.floor(audio.currentTime);
    $(".elapsed").textContent =
      Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    seek.valueAsNumber = audio.duration
      ? (100 * audio.currentTime) / audio.duration
      : 0;
    seek.style.setProperty("--played", seek.value + "%");
  }
  function position(open: boolean) {
    const fallback = panel.classList.contains("fallback");
    const speaker = fallback ? $(".poster") : canvas;
    const before = speaker.getBoundingClientRect();
    gsap.killTweensOf(speaker);
    gsap.set(speaker, { clearProps: "transform" });
    panel.classList.toggle("projecting", open);
    if (!fallback) viewer()?.light(open);
    if (reduced.matches) return;
    const after = speaker.getBoundingClientRect();
    const size = (r: DOMRect) => Math.min(r.width, r.height);
    gsap.fromTo(
      speaker,
      {
        y: before.top + before.height / 2 - after.top - after.height / 2,
        scale: size(before) / size(after),
      },
      {
        y: 0,
        scale: 1,
        duration: 0.45,
        ease: "power3.out",
        clearProps: "transform",
      },
    );
  }
  function close(focus = false) {
    if (projection.hidden) return;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    projection.hidden = true;
    panel.classList.remove("sounding");
    position(false);
    gsap.killTweensOf(card);
    if (focus)
      ($(".touch-cap").hidden ? canvas : $(".touch-cap")).focus({
        preventScroll: true,
      });
  }
  function activate() {
    if (!projection.hidden) return close(true);
    if (!audio) {
      audio = new Audio();
      audio.onplay = audio.onpause = state;
      audio.onplaying = () =>
        ($(".song small").textContent = tracks[index].artist);
      audio.onended = () => select(index + 1);
      audio.ontimeupdate = audio.ondurationchange = progress;
    }
    projection.hidden = false;
    position(true);
    select(index);
    if (!reduced.matches)
      gsap.fromTo(
        card,
        {
          opacity: 0,
          y: 60,
          scale: 0.46,
          rotateX: -38,
          transformPerspective: 700,
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          rotateX: 0,
          duration: 0.48,
          delay: 0.09,
          ease: "power3.out",
          clearProps: "transform,opacity",
        },
      );
    toggle.focus({ preventScroll: true });
  }
  $(".dismiss").onclick = () => close(true);
  $(".prev").onclick = () => select(index - 1);
  $(".next").onclick = () => select(index + 1);
  toggle.onclick = () => (audio.paused ? play() : audio.pause());
  seek.oninput = () => {
    if (Number.isFinite(audio.duration))
      audio.currentTime = (audio.duration * seek.valueAsNumber) / 100;
    progress();
  };
  return { activate, close, visible: () => !projection.hidden };
}
