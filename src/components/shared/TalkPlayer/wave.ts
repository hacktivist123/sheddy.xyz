// A continuous stroke through the clip's loud and quiet passages.
export function previewWave() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.classList.add("preview-progress");
  const track = document.createElementNS(ns, "path");
  const played = document.createElementNS(ns, "path");
  svg.append(track, played);

  function progress(video: HTMLVideoElement) {
    const fraction = video.currentTime / video.duration || 0;
    played.style.clipPath = `inset(0 ${100 - fraction * 100}% 0 0)`;
  }
  function draw(voice: number[]) {
    svg.setAttribute("viewBox", `0 -8 ${(voice.length + 1) * 10} 16`);
    let d = "M0 0";
    let y = 0;
    for (const [i, level] of [...voice, 0].entries()) {
      const next = (i % 2 ? 1 : -1) * level ** 2 / 7;
      d += ` c5 0 5 ${next - y} 10 ${next - y}`;
      y = next;
    }
    track.setAttribute("d", d);
    played.setAttribute("d", d);
    played.style.clipPath = "inset(0 100% 0 0)";
  }
  return { svg, draw, progress };
}
