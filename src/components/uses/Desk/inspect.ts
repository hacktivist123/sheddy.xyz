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
    status = $(".rotation span");
  let studio: Promise<typeof import("./Viewer/viewer")> | undefined,
    instance: DeskViewer,
    current: { object: string } | null,
    drag: [number, number] | null,
    frame: number,
    dx = 0,
    dy = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const player = musicPlayer(panel, () => instance, reduced);
  const brew = $(".brew");
  let busy = false,
    returnTimer: ReturnType<typeof setTimeout>;
  const spin = { angle: 0 };
  function step(distance: number) {
    if (busy) return;
    gsap.killTweensOf(spin);
    if (reduced.matches) return rotate(distance, 0);
    spin.angle = 0;
    let previous = 0;
    gsap.to(spin, {
      angle: distance,
      duration: 0.36,
      ease: "power3.out",
      onUpdate() {
        rotate(spin.angle - previous, 0);
        previous = spin.angle;
      },
    });
  }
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
    instance?.stop();
    document.dispatchEvent(new Event("vertuo:stop"));
    clearTimeout(returnTimer);
    busy = false;
    brew.hidden = true;
    panel.classList.remove("brewing", "station");
    gsap.killTweensOf(spin);
    cancelAnimationFrame(frame);
    frame = dx = dy = 0;
    gsap.killTweensOf(poster);
    poster.style.transform = "";
    player.close();
    current = null;
    panel.hidden = true;
  }

  async function inspect(data: {
    object: string;
    name: string;
    detail?: string;
  }) {
    close();
    canvas.setAttribute(
      "aria-label",
      data.object === "cup"
        ? "Coffee mug. Use arrows to rotate or Enter to reveal the machine."
        : data.object === "pod"
          ? "HomePod mini. Use arrows to rotate or Enter to play music."
          : "Drag or use the arrow keys to rotate the model",
    );
    current = data;
    panel.hidden = false;
    const { object, name = "", detail } = data;
    poster.src = "/uses/" + object + ".webp";
    poster.hidden = false;
    canvas.style.opacity = "0";

    panel.setAttribute("aria-label", name);
    $(".touch-cap").hidden = true;
    panel.classList.remove("fallback");
    status.textContent = "Loading model…";
    back.focus({ preventScroll: true });
    try {
      studio ??= import("./Viewer/viewer");
      const model = await studio;
      if (!model.isObjectName(object)) throw new Error("Unknown desk object");
      if (current !== data) return;
      instance ??= model.viewer(canvas);
      await instance.show(object);
      if (current !== data) return;
      canvas.style.opacity = "1";
      poster.hidden = true;
      status.textContent = name + " · Drag to rotate";
      if (object === "station") stationReady();
    } catch (error) {
      if (current !== data) return;
      $(".touch-cap").hidden = object !== "pod";
      panel.classList.add("fallback");
      status.textContent = name + " · " + detail;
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
    gsap.killTweensOf(spin);
    cancelAnimationFrame(frame);
    frame = dx = dy = 0;
  }
  async function activate() {
    if (busy || !current) return;
    if (current.object === "pod") return player.activate();
    if (panel.classList.contains("station")) {
      lock();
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
      status.textContent = "Vertuo Pop";
      await instance.show("station");
      if (current) instance.reveal(reduced.matches, stationReady);
    }
  }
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
      ["pod", "cup", "station"].includes(current?.object ?? "") &&
      poster.hidden &&
      ["Enter", " "].includes(e.key)
    ) {
      e.preventDefault();
      if (!e.repeat) activate();
      return;
    }
    if (player.visible() || busy) return;
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [0.2, 0],
      ArrowRight: [-0.2, 0],
      ArrowUp: [0, 0.15],
      ArrowDown: [0, -0.15],
    };
    const delta = directions[e.key];
    if (delta) {
      e.preventDefault();
      rotate(...delta);
    }
  });
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || busy) return;
    gsap.killTweensOf(spin);
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
    tapping =
      ["pod", "cup", "station"].includes(current?.object ?? "") &&
      poster.hidden &&
      instance?.onTop(...drag);
  };
  let tapping = false;
  canvas.onpointerup = (e) => {
    if (
      tapping &&
      drag &&
      Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 7 &&
      instance.onTop(e.clientX, e.clientY)
    )
      activate();
    tapping = false;
  };
  canvas.onpointermove = (e) => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    if (tapping && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 7)
      return;
    tapping = false;
    if (player.visible() || busy) return;
    const k = 5 / Math.min(canvas.clientWidth, canvas.clientHeight);
    rotate((drag[0] - e.clientX) * k, (e.clientY - drag[1]) * k);
    drag = [e.clientX, e.clientY];
  };
  canvas.onlostpointercapture = () => (drag = null);
  $<HTMLButtonElement>(".rotation button").onclick = () => step(Math.PI / 6);
  $(".rotation button:last-child").onclick = () => step(-Math.PI / 6);
  return { inspect, close };
}
