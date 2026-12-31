import { showLoading } from "@/components/shared/loading";
import { bindCamera } from "./Scene/camera";
import { musicPlayer } from "./Projection/projection";
import { gsap } from "gsap";
import type { DeskViewer } from "./Viewer/viewer";
export function mountInspector(host: HTMLElement, backToDesk: () => void) {
  const root = host.shadowRoot!,
    $ = <E extends Element = HTMLElement>(s: string) =>
      root.querySelector<E>(s)!;
  const panel = $(".inspect"),
    canvas = $<HTMLCanvasElement>("canvas"),
    poster = $<HTMLImageElement>(".poster"),
    back = $(".back"),
    glass = $(".desk-glass"),
    status = $(".model-status");
  let studio: Promise<typeof import("./Viewer/viewer")> | undefined,
    instance: DeskViewer,
    current: { object: string; openMac?: () => void } | null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const player = musicPlayer(panel, () => instance, reduced);
  const hint = $<HTMLButtonElement>(".object-hint");
  let clearHint = () => {};
  function offerAction(object: string) {
    const action = {
      pod: ["Play music", "M6 4v16l14-8z"],
      cup: ["Make coffee", "M2 5h16v2h4v7h-5q-2 5-7 5-8 0-8-9zM18 9v3h2V9zM2 20h18v2H2z"],
    }[object];
    if (!action) return;
    $(".object-hint span").textContent = action[0];
    $(".object-hint path").setAttribute("d", action[1]);

    // Count only uninterrupted time with the loaded model in view.
    let visible = false;
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      clearTimeout(timer);
      if (visible && !document.hidden)
        timer = setTimeout(() => {
          stopWatching();
          hint.hidden = false;
        }, 4000);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5;
      schedule();
    }, { threshold: 0.5 });
    function stopWatching() {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
    }
    observer.observe(canvas);
    document.addEventListener("visibilitychange", schedule);
    clearHint = () => {
      stopWatching();
      hint.hidden = true;
    };
  }
  const brew = $(".brew");
  let busy = false,
    returnTimer: ReturnType<typeof setTimeout>;
  let frame = 0,
    dx = 0,
    dy = 0;
  const rotate = (x: number, y: number) => {
    dx += x;
    dy += y;
    if (!frame)
      frame = requestAnimationFrame(() => {
        instance?.turn(dx, dy);
        frame = 0;
        dx = dy = 0;
      });
  };
  const resize = new ResizeObserver(() => {
    if (!panel.hidden)
      instance?.resize(canvas.clientWidth, canvas.clientHeight);
  });
  resize.observe(canvas);
  function close() {
    if (!current) return;
    clearHint();
    camera.exitFullscreen();
    glass.hidden = true;
    instance?.stop();
    document.dispatchEvent(new Event("vertuo:stop"));
    clearTimeout(returnTimer);
    busy = false;
    brew.hidden = true;
    panel.classList.remove("brewing", "station");
    cancelAnimationFrame(frame);
    frame = dx = dy = 0;
    gsap.killTweensOf([poster, canvas]);
    gsap.set([poster, canvas], { clearProps: "transform" });
    player.close();
    current = null;
    panel.hidden = true;
  }

  async function inspect(data: {
    object: string;
    name: string;
    detail?: string;
    origin?: DOMRect;
    openMac?: () => void;
  }) {
    close();
    canvas.setAttribute(
      "aria-label",
      data.object === "mac"
        ? "MacBook Air. Use arrows to rotate or Enter to open my Mac."
        : data.object === "cup"
          ? "Coffee mug. Use arrows to rotate or Enter to reveal the machine."
          : data.object === "pod"
            ? "HomePod mini. Use arrows to rotate or Enter to play music."
            : "Drag or use the arrow keys to rotate the model",
    );
    hint.hidden = true;
    current = data;
    panel.hidden = false;
    const { object, name = "", detail } = data;
    poster.src = "/uses/" + object + ".webp";
    poster.hidden = false;
    canvas.style.opacity = "0";

    panel.setAttribute("aria-label", name);
    $(".touch-cap").hidden = true;
    panel.classList.remove("fallback");
    showLoading(status, "Loading model");
    if (data.origin && !reduced.matches) {
      const start = data.origin;
      const end = canvas.getBoundingClientRect();
      const startY = Math.min(start.y + start.height / 2, end.bottom - start.width / 2);
      gsap.fromTo(
        [poster, canvas],
        {
          x: start.x + start.width / 2 - end.x - end.width / 2,
          y: startY - end.y - end.height / 2,
          scale: start.width / Math.min(end.width, end.height),
        },
        {
          scale: 1,
          x: 0,
          y: 0,
          duration: 0.32,
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    }
    back.focus({ preventScroll: true });
    try {
      studio ??= import("./Viewer/viewer");
      const model = await studio;
      if (!model.isObjectName(object)) throw new Error("Unknown desk object");
      if (current !== data) return;
      instance ??= model.viewer(canvas, (zoom) => {
        $('[data-camera="less"]').setAttribute(
          "aria-disabled",
          String(zoom === 1),
        );
        $('[data-camera="more"]').setAttribute(
          "aria-disabled",
          String(zoom === 2.5),
        );
      });
      await instance.show(object);
      if (current !== data) return;
      canvas.style.opacity = "1";
      poster.hidden = true;
      glass.hidden = false;
      status.textContent = detail ? name + " · " + detail : name;
      if (object === "station") stationReady();
      else offerAction(object);
    } catch (error) {
      if (current !== data) return;
      $(".touch-cap").hidden = object !== "pod";
      panel.classList.add("fallback");
      status.textContent = detail ? name + " · " + detail : name;
      console.warn("3D view unavailable", error);
    }
  }
  function stationReady() {
    busy = false;
    panel.classList.add("station");
    brew.hidden = false;
    status.textContent = "Vertuo Pop";
    canvas.setAttribute(
      "aria-label",
      "Nespresso Vertuo Pop. Use arrows to rotate or Enter to brew.",
    );
  }
  function lock() {
    busy = true;
    cancelAnimationFrame(frame);
    frame = dx = dy = 0;
  }
  async function activate() {
    if (busy || !current) return;
    clearHint();
    if (current.openMac) return current.openMac();
    if (current.object === "pod") {
      instance.reset();
      return player.activate();
    }
    if (panel.classList.contains("station")) {
      lock();
      instance.reset();
      brew.hidden = true;
      panel.classList.add("brewing");
      status.textContent = "Brewing Double Espresso Dolce…";
      canvas.focus({ preventScroll: true });
      instance.brew(reduced.matches, () => {
        status.textContent = "Double Espresso Dolce";
        returnTimer = setTimeout(
          async () => {
            if (!current) return;
            await instance.show("cup");
            if (!current) return;
            panel.classList.remove("brewing", "station");
            current = { object: "cup" };
            busy = false;
            canvas.setAttribute(
              "aria-label",
              "Coffee mug. Use arrows to rotate or Enter to reveal the machine.",
            );
            status.textContent = "Coffee mug · Drag to rotate";
          },
          reduced.matches ? 450 : 1250,
        );
      });
    } else if (current.object === "cup") {
      lock();
      canvas.focus({ preventScroll: true });
      status.textContent = "Vertuo Pop";
      await instance.show("station");
      if (current) instance.reveal(reduced.matches, stationReady);
    }
  }
  hint.onclick = activate;
  brew.onclick = activate;
  $(".touch-cap").onclick = player.activate;
  back.onclick = backToDesk;
  root.addEventListener("keydown", (e) => {
    if (!(e instanceof KeyboardEvent)) return;
    if (panel.hidden) return;
    if (e.key === "Escape")
      return player.visible() ? player.close(true) : backToDesk();
    if (
      e.target === canvas &&
      ["mac", "pod", "cup", "station"].includes(current?.object ?? "") &&
      poster.hidden &&
      ["Enter", " "].includes(e.key)
    ) {
      e.preventDefault();
      if (!e.repeat) activate();
      return;
    }
  });
  const ready = () => !busy && !player.visible() && !glass.hidden;
  const camera = bindCamera(panel, canvas, {
    rotate(x, y) {
      if (ready()) rotate(x, y);
    },
    zoom(factor, immediate) {
      return ready() && instance.zoom(factor, immediate || reduced.matches);
    },
    choose() {
      if (!ready()) return;
      cancelAnimationFrame(frame);
      frame = dx = dy = 0;
      instance.reset();
    },
    tap(e) {
      if (
        !busy &&
        !glass.hidden &&
        ["mac", "pod", "cup", "station"].includes(current?.object ?? "") &&
        instance.onTop(e.clientX, e.clientY)
      )
        void activate();
    },
  });
  return { inspect, close };
}
