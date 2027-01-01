type Camera = {
  zoom(factor: number, immediate?: boolean): boolean;
  rotate(dx: number, dy: number, immediate?: boolean): void;
  tap?(event: PointerEvent): void;
  hit?(event: PointerEvent): { id: number; screen: boolean } | undefined;
  hover?(event?: PointerEvent): void;
  choose(id: number): void;
  keyboardAction?(): (() => void) | undefined;
  action?(id: number, screen: boolean): (() => void) | undefined;
};

export function bindCamera(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  camera: Camera,
) {
  const button = (id: string) =>
    stage.querySelector<HTMLButtonElement>("[data-camera=" + id + "]")!;
  const full = button("full");
  let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
  let tap: { x: number; y: number; at: number } | undefined;
  let timer: number | undefined;
  let span = 0;
  function cancel() {
    window.clearTimeout(timer);
    tap = undefined;
    camera.hover?.();
  }
  function reset() {
    cancel();
    camera.choose(-1);
  }
  function changeZoom(factor: number) {
    cancel();
    camera.zoom(factor);
  }
  button("more").onclick = () => changeZoom(0.8);
  button("less").onclick = () => changeZoom(1.25);
  button("reset").onclick = reset;

  // Safari on iPhone may only support fullscreen video.
  const root = stage.getRootNode() as ShadowRoot | Document;
  const expanded = () => root.fullscreenElement === stage || modal.open;
  function sync() {
    full.setAttribute(
      "aria-label",
      expanded() ? "Exit fullscreen" : "Fullscreen",
    );
    full.setAttribute("aria-pressed", String(expanded()));
  }
  const holder = stage.parentElement!;
  const modal = document.createElement("dialog");
  modal.className = "desk-fullscreen";

  modal.onclose = () => {
    holder.append(stage);
    document.documentElement.classList.remove("desk-expanded");
    modal.remove();
    sync();
    if (!stage.hidden && !canvas.hidden && !holder.hidden)
      full.focus({ preventScroll: true });
  };
  document.addEventListener("fullscreenchange", sync);
  async function exitFullscreen() {
    cancel();
    drag = undefined;
    span = 0;
    if (modal.open) modal.close();
    if (root.fullscreenElement === stage) await document.exitFullscreen();
  }
  canvas.addEventListener("webglcontextlost", exitFullscreen);
  full.onclick = async () => {
    cancel();
    if (root.fullscreenElement === stage) return document.exitFullscreen();
    if (modal.open) return modal.close();
    try {
      await stage.requestFullscreen();
    } catch {
      modal.setAttribute(
        "aria-label",
        stage.getAttribute("aria-label") || "Fullscreen",
      );
      (root instanceof ShadowRoot ? root : document.body).append(modal);
      modal.append(stage);
      modal.showModal();
      document.documentElement.classList.add("desk-expanded");
      sync();
    }
  };
  stage.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (expanded()) e.stopPropagation();
      if (modal.open) {
        e.preventDefault();
        modal.close();
      } else if (!expanded()) reset();
      return;
    }
    if (e.target !== canvas || e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case "Enter": {
        const action = camera.keyboardAction?.();
        if (!action || e.repeat) return;
        void exitFullscreen().then(action);
        break;
      }
      case "Home":
        reset();
        break;
      case "+":
      case "=":
        changeZoom(0.8);
        break;
      case "-":
        changeZoom(1.25);
        break;
      case "ArrowLeft":
      case "ArrowRight":
        cancel();
        camera.rotate(e.key === "ArrowLeft" ? -0.22 : 0.22, 0);
        break;
      case "ArrowUp":
      case "ArrowDown":
        cancel();
        camera.rotate(0, e.key === "ArrowUp" ? 0.15 : -0.15);
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || span) return;
    camera.hover?.();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (span) return;
    if (!drag) {
      if (e.pointerType !== "touch") camera.hover?.(e);
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (camera.hit && !drag.moved && e.pointerType === "touch" && !expanded() &&
        Math.abs(dy) > Math.abs(dx)) return;
    if (!drag.moved) cancel();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true };
    camera.rotate(
      (-2 * dx) / canvas.clientWidth,
      (1.2 * dy) / canvas.clientHeight,
      true,
    );
  };
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const moved = drag.moved;
    drag = undefined;
    if (moved) return;
    const now = performance.now();
    if (
      tap &&
      now - tap.at < 310 &&
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 26
    )
      return reset();
    cancel();
    tap = { x: e.clientX, y: e.clientY, at: now };
    if (camera.tap) return camera.tap(e);
    const hit = camera.hit?.(e);
    if (hit && hit.id >= 0)
      timer = window.setTimeout(async () => {
        if (holder.hidden) return;
        const action = camera.action?.(hit.id, hit.screen);
        if (!action) return camera.choose(hit.id);
        // Leave the fullscreen focus boundary before focusing an object.
        await exitFullscreen();
        action();
      }, 310);
  };
  canvas.onpointerleave = () => camera.hover?.();
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (e.pointerId === drag?.id) drag = undefined;
  };
  // Keep page scrolling available over the entire room. Trackpad pinch sends Ctrl+wheel.
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (
        (!e.ctrlKey && !expanded()) ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      cancel();
      if (
        camera.zoom(Math.exp(delta * (e.ctrlKey ? 0.009 : 0.002)), true) ||
        e.ctrlKey
      )
        e.preventDefault();
    },
    { passive: false },
  );
  const distance = (e: TouchEvent) =>
    Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY,
    );
  canvas.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      cancel();
      drag = undefined;
      span = distance(e);
    },
    { passive: false },
  );
  canvas.addEventListener(
    "touchmove",
    (e) => {
      if (!span || e.touches.length !== 2) return;
      e.preventDefault();
      const next = Math.max(1, distance(e));
      camera.zoom(span / next, true);
      span = next;
    },
    { passive: false },
  );
  canvas.ontouchend = canvas.ontouchcancel = () => {
    span = 0;
  };
  return { cancel, exitFullscreen };
}
