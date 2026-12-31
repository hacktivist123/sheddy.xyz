import { previewWave } from "@/components/shared/TalkPlayer/wave";
import { arrow } from "@/components/shared/arrow";
import { talks } from "@/data/reels";
import { gsap } from "gsap";
export function createReels(stage: HTMLElement) {
  const wrap = (n: number) =>
    ((n % talks.length) + talks.length) % talks.length;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const icon = (d: string) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    d +
    "</svg>";
  const play = icon('<path fill="currentColor" d="M6 4L20 12L6 20Z"/>');
  const pause = icon('<path stroke-width="4" d="M8 5V19M16 5V19"/>');
  const sound = (muted: boolean) =>
    icon(
      '<path d="M3 9H7L12 5V19L7 15H3Z"/><path d="' +
        (muted
          ? "M16 10L21 15M16 15L21 10"
          : "M16 8Q20 12 16 16M19 5Q26 12 19 19") +
        '"/>',
    );
  const asset = (name: string) => "/home/" + name;

  let cleanup: (() => void) | undefined,
    step: (delta: number, keyboard?: boolean) => void,
    active = 0,
    muted = true,
    paused = reduce.matches;
  function draw() {
    cleanup?.();

    stage.innerHTML =
      `<div class="reel-window" role="group" tabindex="0" aria-label="Talk previews. Use left or right arrow keys to browse."></div><div class="controls"><div class="actions"><button class="toggle"></button><button aria-label="Previous talk">${arrow("left")}</button><button aria-label="Next talk">${arrow("right")}</button></div></div>`;
    const $ = <E extends Element = HTMLElement>(s: string) =>
        stage.querySelector<E>(s)!,
      roll = $(".reel-window"),
      wave = previewWave(),
      bar = wave.svg;
    const [toggle, prev, next] = stage.querySelectorAll("button");
    const slots = [-2, -1, 0, 1, 2].map(() =>
      roll.appendChild(document.createElement("div")),
    );
    const video = document.createElement("video");
    video.preload = "none";
    video.playsInline = true;
    video.loop = true;
    video.muted = muted;
    video.setAttribute("aria-hidden", "true");
    let phone: boolean,
      width: number,
      height: number,
      stride: number,
      drag: {
        id: number;
        x: number;
        last: number;
        t: number;
        origin: number;
        v: number;
        d: number;
        moved?: boolean;
      } | null,
      visible = false,
      alive = true,
      motion: gsap.core.Tween | undefined,
      frame = 0,
      chosen = -1;
    const pos = { x: active };
    let target = active;
    let nearby = false;
    const posters = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      nearby = true;
      posters.disconnect();
      for (const img of roll.querySelectorAll<HTMLImageElement>("img[data-src]")) {
        img.src = img.dataset.src!;
        delete img.dataset.src;
      }
    }, { rootMargin: "700px 0px" });
    posters.observe(roll);
    function fill(el: HTMLElement, i: number) {
      if (el.dataset.index === String(i)) return;
      el.className = "slot";
      el.dataset.index = String(i);

      const x = talks[i];
      el.dataset.topic = x.word;
      el.style.cssText = "--ink:" + x.ink + ";--tint:" + x.tint;
      const source = nearby ? "src" : "data-src";
      el.innerHTML =
        '<div class="shot"><img loading="lazy" decoding="async" draggable="false" alt="" ' + source + '="' +
        asset("reels/" + x.file + ".jpg") +
        '"></div><div class="print"><div class="tag">' +
        x.event +
        '<span class="runtime">' +
        x.duration +
        '</span></div><div class="word">' +
        x.word +
        "</div><h2>" +
        x.title +
        "</h2></div>";
      const full = document.createElement("a");
      full.className = "watch-talk";
      full.href = "https://www.youtube.com/watch?v=" + x.id;
      full.target = "_blank";
      full.rel = "noopener";
      full.draggable = false;
      full.textContent = "Watch full talk";
      full.setAttribute("aria-label", "Watch full talk on YouTube: " + x.title);
      el.querySelector<HTMLElement>(".tag")!.append(full);
      const audio = document.createElement("button");
      audio.className = "preview-audio";
      el.append(audio);
      audio.onclick = () => {
        const index = Math.round(pos.x) + Number(el.dataset.diff);
        if (wrap(index) !== chosen) {
          go(index, true);
          return;
        }
        video.muted = muted = !muted;
        if (!muted) paused = false;
        buttons();
        sync();
      };
      updateAudio(el);
    }
    function updateAudio(el: HTMLElement) {
      const audio = el.querySelector<HTMLElement>(".preview-audio")!;
      const silent = muted || Number(el.dataset.index) !== chosen;
      audio.innerHTML = sound(silent);
      audio.setAttribute(
        "aria-label",
        (silent ? "Unmute " : "Mute ") + talks[Number(el.dataset.index)].title,
      );
    }
    const sideScale = 0.925;
    function paint() {
      const center = Math.round(pos.x);
      for (let j = center - 2; j <= center + 2; j++) {
        const el = slots[((j % 5) + 5) % 5],
          d = j - pos.x,
          k = Math.min(1, Math.abs(d));
        fill(el, wrap(j));
        const scale = 1 - (1 - sideScale) * k;
        const dx = d * stride;
        el.style.width = width + "px";
        el.style.height = height + "px";
        el.style.zIndex = String(Math.round(100 - 40 * Math.abs(d)));
        el.style.transform =
          "translate(-50%,-50%) translate3d(" +
          dx +
          "px,0px,0) scale(" +
          scale +
          ")";
        el.style.opacity = String(Math.min(1, Math.max(0, 2 - Math.abs(d))));
        el.style.pointerEvents = Math.abs(d) >= 1.95 ? "none" : "auto";
        el.dataset.diff = String(Math.round(d));
        const hidden = Math.abs(d) > (phone ? 0.5 : 1.5);
        if (el.inert !== hidden) el.inert = hidden;
        // Interpolate the scroll entrance too, so crossing halfway never snaps.
        el.style.translate = `0 calc(${0.34 + 0.66 * k} * var(--rise, 0px))`;
        el.style.rotate = `calc(${Math.sign(d) * k} * var(--lean, 0deg))`;
        if (bar.parentNode === el) bar.style.opacity = String(1 - k);
      }
    }
    let measuredWidth = -1;
    function resize(initial = false) {
      const w = roll.clientWidth;
      measuredWidth = w;
      phone = w <= 560;
      // Fit one full poster, two scaled neighbours and two equal gaps.
      const gap = Math.min(24, w * 0.022);
      width = phone
        ? Math.round(w * 0.79)
        : (w - 2 * gap) / (1 + 2 * sideScale);
      height = Math.round(width * (phone ? 1.58 : 1.48));
      stride = phone ? width * 1.04 : (w - width * sideScale) / 2;
      roll.style.height = height + "px";
      if (!initial) paint();
    }
    function buttons() {
      toggle.innerHTML = paused ? play : pause;
      toggle.setAttribute(
        "aria-label",
        paused ? "Play preview" : "Pause preview",
      );
      slots.forEach(updateAudio);
    }
    function sync() {
      if (!alive) return;
      if (!visible || document.hidden) {
        unmuteOnArrival = false;
        video.muted = muted = true;
        buttons();
      }
      if (paused || !visible || document.hidden) {
        video.pause();
        return;
      }
      if (!video.hasAttribute("src"))
        video.src = asset("reels/" + talks[chosen].file + ".mp4");
      video.play().catch((e) => {
        if (e.name === "AbortError" || !alive) return;
        if (!video.muted) {
          video.muted = muted = true;
          buttons();
          sync();
          return;
        }
        paused = true;
        buttons();
      });
    }
    function progress() {
      if (!video.paused && alive) {
        wave.progress(video);
        frame = requestAnimationFrame(progress);
      }
    }
    video.onplaying = () => {
      video.classList.add("ready");
      cancelAnimationFrame(frame);
      progress();
    };
    // Keep the last frame on the card when the single player moves away.
    // Otherwise the side card cuts back to its poster mid-gesture.
    function holdFrame() {
      const shot = video.parentElement;
      if (!shot?.isConnected || video.readyState < video.HAVE_CURRENT_DATA) return;
      const still = shot.querySelector("canvas") ?? document.createElement("canvas");
      still.width = video.videoWidth;
      still.height = video.videoHeight;
      const context = still.getContext("2d", { alpha: false });
      if (!context) return;
      context.drawImage(video, 0, 0);
      still.setAttribute("aria-hidden", "true");
      video.before(still);
    }
    let unmuteOnArrival = false;
    function settle() {
      pos.x = target;
      paint();
      active = wrap(target);
      if (chosen !== active) {
        chosen = active;
        video.muted = muted = !unmuteOnArrival;
        if (unmuteOnArrival) paused = false;
        unmuteOnArrival = false;
        buttons();
        holdFrame();
        video.classList.remove("ready");
        wave.draw(talks[chosen].voice);
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      const slot = slots[((target % 5) + 5) % 5];
      if (video.parentNode !== slot.firstChild) {
        slot.firstElementChild!.append(video);
        slot.append(bar);
        bar.style.removeProperty("opacity");
      }
      sync();
    }
    function go(n: number, withSound = false, keyboard = false) {
      unmuteOnArrival = withSound;
      if (wrap(n) !== chosen && !muted) {
        video.muted = muted = true;
        buttons();
      }
      motion?.kill();
      target = n;
      if (keyboard || reduce.matches || n === pos.x) return settle();
      motion = gsap.to(pos, {
        x: target,
        duration: 0.28,
        ease: "power2.out",
        onUpdate: paint,
        onComplete: settle,
      });
    }
    step = (d, keyboard) => go(target + d, false, keyboard);
    prev.onclick = (e) => step(-1, e.detail === 0);
    next.onclick = (e) => step(1, e.detail === 0);
    toggle.onclick = () => {
      paused = !paused;
      buttons();
      sync();
    };
    roll.onpointerdown = (e) => {
      if (!(e.target instanceof Element) || e.target.closest("button, a"))
        return;
      if (!e.isPrimary || e.button !== 0) return;
      motion?.kill();
      drag = {
        id: e.pointerId,
        x: e.clientX,
        last: e.clientX,
        t: e.timeStamp,
        origin: pos.x,
        v: 0,
        d: Number(e.target.closest<HTMLElement>(".slot")?.dataset.diff || 0),
      };
      roll.setPointerCapture(e.pointerId);
    };
    roll.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const delta = e.clientX - drag.x;
      if (Math.abs(delta) < 5 && !drag.moved) return;
      drag.moved = true;
      drag.v = (e.clientX - drag.last) / Math.max(1, e.timeStamp - drag.t);
      drag.last = e.clientX;
      drag.t = e.timeStamp;
      pos.x = drag.origin - Math.max(-1, Math.min(1, delta / stride));
      paint();
    };
    roll.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const g = drag;
      drag = null;
      if (!g.moved) {
        if (g.d) go(Math.round(pos.x) + g.d);
        else {
          go(Math.round(pos.x));
          toggle.click();
        }
      } else {
        const shift = pos.x - g.origin,
          speed = e.timeStamp - g.t < 90 ? g.v : 0;
        const dir =
          Math.abs(shift) > 0.18
            ? Math.sign(shift)
            : Math.abs(speed) > 0.43
              ? -Math.sign(speed)
              : 0;
        go(Math.round(g.origin) + dir);
      }
    };
    const cancelDrag = () => {
      drag = null;
      go(Math.round(pos.x));
    };
    roll.onpointercancel = cancelDrag;
    roll.onlostpointercapture = () => {
      if (drag) cancelDrag();
    };
    let last = 0,
      sum = 0,
      locked = false;
    roll.onwheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return;
      e.preventDefault();
      if (e.timeStamp - last > 140) {
        sum = 0;
        locked = false;
      }
      last = e.timeStamp;
      sum += e.deltaX;
      if (!locked && Math.abs(sum) > 26) {
        step(Math.sign(sum));
        locked = true;
      }
    };
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)!;
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        sync();
      },
      { threshold: 0.5 },
    );
    // Changing the reel height also resizes the page. Let observers finish
    // measuring it before writing the new height.
    let resizeFrame = 0;
    const ro = new ResizeObserver(() => {
      if (roll.clientWidth === measuredWidth || resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        resize();
      });
    });
    resize(true);
    settle();
    ro.observe(roll);
    io.observe(roll);
    document.addEventListener("visibilitychange", sync);
    cleanup = () => {
      alive = false;
      motion?.kill();
      cancelAnimationFrame(frame);
      video.pause();
      video.removeAttribute("src");
      video.load();
      posters.disconnect();
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(resizeFrame);
      document.removeEventListener("visibilitychange", sync);
    };
  }
  return { draw, step: (d: number) => step(d, true), destroy: () => cleanup?.() };
}
