import { musicPlayer } from "./Projection/projection";
import { gsap } from "gsap";
import type { DeskViewer } from "./Viewer/viewer";
export function mountInspector(
  host: HTMLElement,
  launch: (name: string, option?: string) => void,
) {
  const root = host.shadowRoot!,
    $ = <E extends Element = HTMLElement>(s: string) =>
      root.querySelector<E>(s)!;
  const panel = $(".inspect"),
    still = $(".still"),
    canvas = $<HTMLCanvasElement>("canvas"),
    poster = $<HTMLImageElement>(".poster"),
    back = $(".back"),
    status = $(".rotation span");
  let studio: Promise<typeof import("./Viewer/viewer")> | undefined,
    instance: DeskViewer,
    current: HTMLElement | null,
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
    const button = current;
    current = null;
    panel.hidden = true;
    still.hidden = false;

    button.focus({ preventScroll: true });
  }

  async function inspect(
    button: HTMLElement,
    data: DOMStringMap = button.dataset,
  ) {
    if (!$(".desktop").hidden) $(".return").click();
    const start = button.getBoundingClientRect();
    canvas.setAttribute(
      "aria-label",
      data.object === "cup"
        ? "Coffee mug. Use arrows to rotate or Enter to reveal the machine."
        : data.object === "pod"
          ? "HomePod mini. Use arrows to rotate or Enter to play music."
          : "Drag or use the arrow keys to rotate the model",
    );
    current = button;
    panel.hidden = false;
    still.hidden = true;
    const { object, name = "", detail } = data;
    poster.src = "/uses/" + object + ".webp";
    poster.hidden = false;
    canvas.style.opacity = "0";

    panel.setAttribute("aria-label", name);
    $(".touch-cap").hidden = true;
    panel.classList.remove("fallback");
    status.textContent = "Loading model…";
    if (!reduced.matches) {
      const end = poster.getBoundingClientRect();
      gsap.fromTo(
        poster,
        {
          x: start.x + start.width / 2 - end.x - end.width / 2,
          y: start.y + start.height / 2 - end.y - end.height / 2,
          scale: start.width / Math.min(end.width, end.height),
        },
        {
          scale: 1,
          x: 0,
          y: 0,
          duration: 0.32,
          overwrite: true,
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
      if (current !== button) return;
      instance ??= model.viewer(canvas);
      await instance.show(object);
      if (current !== button) return;
      canvas.style.opacity = "1";
      poster.hidden = true;
      status.textContent = name + " · Drag to rotate";
      if (object === "station") stationReady();
    } catch (error) {
      if (current !== button) return;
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
    if (current.dataset.object === "pod") return player.activate();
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
            current = $(".cup");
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
    } else if (current.dataset.object === "cup") {
      lock();
      status.textContent = "Vertuo Pop";
      await instance.show("station");
      if (current) instance.reveal(reduced.matches, stationReady);
    }
  }
  brew.onclick = activate;
  $(".touch-cap").onclick = player.activate;
  back.onclick = close;
  root.addEventListener("keydown", (e) => {
    if (!(e instanceof KeyboardEvent)) return;
    if (panel.hidden) return;
    if (e.key === "Escape")
      return player.visible() ? player.close(true) : close();
    if (
      e.target === canvas &&
      ["pod", "cup", "station"].includes(current?.dataset.object ?? "") &&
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
      ["pod", "cup", "station"].includes(current?.dataset.object ?? "") &&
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
  for (const button of root.querySelectorAll<HTMLElement>(".object")) {
    if (button.dataset.object === "mac") {
      let start: [number, number] | null;
      button.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        start = [e.clientX, e.clientY];
        button.setPointerCapture(e.pointerId);
      };
      button.onpointercancel = () => (start = null);
      button.onpointerup = (e) => {
        if (
          start &&
          Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10
        )
          inspect(button);
        start = null;
      };
      button.onkeydown = (e) => {
        if (e.key === "Enter" && e.shiftKey) {
          e.preventDefault();
          inspect(button);
        }
      };
    } else button.onclick = () => inspect(button);
  }
  return (name: string, trigger: HTMLElement) => {
    if (!panel.hidden) close();
    const object = [...root.querySelectorAll<HTMLElement>(".object")].find(
      (b) => b.dataset.name === name,
    );
    if (name === "Nespresso Vertuo Pop" || name === "Double Espresso Dolce") {
      const id = name === "Nespresso Vertuo Pop" ? "station" : "capsule";
      trigger.dataset.object = id;
      inspect(trigger, {
        object: id,
        name,
        detail: id === "station" ? "Liquorice Black" : "Vertuo",
      });
    } else if (object) inspect(object);
    else launch(name);
  };
}
