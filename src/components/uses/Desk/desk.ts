import { showLoading } from "@/components/shared/loading";
import { saveData } from "@/lib/motion";
import { equipment } from "./Scene/equipment";
import { mountInspector } from "./inspect";
import { tools } from "@/data/uses";
import { mountDesktop, bindDock } from "./Desktop/desktop";
const root = document.querySelector<HTMLElement>(".uses")!;
const expand = root.querySelector<HTMLButtonElement>(".quick button");
if (expand) {
  const details = [
    ...root.querySelectorAll<HTMLDetailsElement>("#inventory details"),
  ];
  const allOpen = () => details.every((el) => el.open);
  const sync = () => {
    expand.textContent = allOpen() ? "Collapse all　−" : "Expand all　+";
  };
  expand.onclick = () => {
    const next = !allOpen();
    details.forEach((el) => (el.open = next));
    sync();
  };
  details.forEach((el) => (el.ontoggle = sync));
}
const host = root.querySelector<HTMLElement>("#desk-space")!;
const model = root.querySelector<HTMLElement>("#desk-model")!;
const stage = model.querySelector<HTMLElement>(".desk-scene")!;
const canvas = stage.querySelector("canvas")!;
const tray = root.querySelector<HTMLElement>(".desk-dock")!;
bindDock(tray, stage, matchMedia("(prefers-reduced-motion: reduce)"));
const pieces = [...tray.querySelectorAll("button")];
const locate = [...root.querySelectorAll<HTMLButtonElement>("[data-locate]")];
const caption = root.querySelector<HTMLElement>(".desk-caption")!;

const desktop = mountDesktop(host, () => show(-1));
const inspector = mountInspector(host, () => show(-1));
let current = -1,
  failed = false;
let camera:
  | Awaited<ReturnType<typeof import("./Scene/scene").mountScene>>
  | undefined;
const piece = (id: number) =>
  pieces.find((b) => Number(b.dataset.piece) === id);
const coffee = equipment.findIndex((row) => row[3] === "CoffeeMug");
const mac = equipment.findIndex((row) => row[3] === "MacBookOpen");

function highlight(id: number) {
  for (const b of pieces) {
    b.classList.toggle("running", Number(b.dataset.piece) === id);
    b.setAttribute("aria-pressed", String(Number(b.dataset.piece) === id));
  }
  for (const b of locate)
    b.classList.toggle(
      "active",
      !model.hidden && Number(b.dataset.locate) === id,
    );
}
function changed(id: number) {
  if (model.hidden) return;
  current = id;
  if (id === mac)
    canvas.setAttribute("aria-description", "Press Enter to open the MacBook screen.");
  else canvas.removeAttribute("aria-description");
  highlight(id);
  const entry = equipment[id];
  caption.querySelector("strong")!.textContent = entry?.[1] ?? "The whole desk";
  const message = caption.querySelector("p")!;
  message.textContent =
    entry?.[2] ??
    (failed ? "3D is unavailable. You can still explore the objects below." : "");
  if (!entry && !failed && !camera) showLoading(message, "Loading the desk");
  caption.hidden = !entry && !failed && !!camera;
  caption.classList.toggle("sr-only", !!piece(id) && id >= 0);
  for (const b of pieces) {
    if (Number(b.dataset.piece) === id && id >= 0)
      b.setAttribute("aria-description", "Select again to inspect device");
    else b.removeAttribute("aria-description");
  }
}
function endFlight() {
  delete root.dataset.flying;
  host.style.removeProperty("--blend");
  stage.style.removeProperty("--shade");
  model.inert = tray.inert = host.inert = false;
}
function closeDetails() {
  if (root.hasAttribute("data-flying")) {
    camera?.stop();
    endFlight();
  }
  host.style.removeProperty("--wallpaper");
  inspector.close();
  desktop.leave();
}
function enterDetail(id: number) {
  closeDetails();
  model.hidden = caption.hidden = true;
  host.hidden = false;
  highlight(id);
}
function inspectPiece(button: HTMLButtonElement) {
  const id = Number(button.dataset.piece);
  const origin = button.querySelector("img")!.getBoundingClientRect();
  enterDetail(id);
  inspector.inspect({
    object: button.dataset.object!,
    name: button.dataset.name!,
    detail: equipment[id]?.[2],
    origin,
  });
}
function open(id: number, app?: string) {
  if (id === mac && !app && camera && !failed && !model.hidden) {
    root.dataset.flying = "";
    model.inert = tray.inert = host.inert = true;
    caption.hidden = true;
    host.style.setProperty("--blend", "0");
    host.hidden = false;
    desktop.launch();
    camera.launch(host, () => {
      endFlight();
      model.hidden = true;
      host
        .shadowRoot!.querySelector<HTMLElement>(".desktop")!
        .focus({ preventScroll: true });
    });
    return;
  }
  enterDetail(id);
  if (id === mac) desktop.launch(app);
  else if (id === coffee) {
    const capsule = app === "Double Espresso Dolce";
    inspector.inspect({
      object: capsule ? "capsule" : "station",
      name: capsule ? app : "Nespresso Vertuo Pop",
    });
  }
}
function show(id: number) {
  const focus = document.activeElement;
  closeDetails();
  host.hidden = true;
  model.hidden = caption.hidden = false;
  if (camera && !failed) camera.select(id);
  else changed(id);
  if (focus instanceof HTMLElement && tray.contains(focus)) return;
  if (!canvas.hidden) canvas.focus({ preventScroll: true });
  else piece(-1)?.focus({ preventScroll: true });
}
function availability(ready: boolean, initial = false) {
  if (!ready && root.hasAttribute("data-flying")) {
    closeDetails();
    host.hidden = true;
  }
  failed = !ready;
  canvas.hidden = !ready;
  stage.querySelector<HTMLElement>(".desk-glass")!.hidden = !ready;
  for (const b of locate) {
    const id = Number(b.dataset.locate);
    b.hidden = failed && !piece(id);
    b.textContent =
      id === mac ? "Inspect device" : ready ? "Find on desk" : "Open object";
    b.setAttribute("aria-label", b.textContent + " · " + equipment[id][1]);
  }
  if (model.hidden) return;
  if (!ready) changed(-1);
  else if (initial && current === -1) camera?.enter();
  else camera?.select(current);
}
function select(id: number) {
  startDesk();
  if (failed && id >= 0) inspectPiece(piece(id)!);
  else show(id);
}
for (const button of pieces) {
  const id = Number(button.dataset.piece);
  button.onclick = () => {
    if (id >= 0 && !model.hidden && id === current) inspectPiece(button);
    else select(id);
  };
}
function center() {
  root.scrollIntoView({
    block: "start",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}
for (const b of locate)
  b.onclick = () => {
    const id = Number(b.dataset.locate);
    if (id === mac) inspectPiece(piece(mac)!);
    else select(id);
    center();
  };
for (const button of root.querySelectorAll<HTMLButtonElement>(
  "#inventory [data-id]",
)) {
  button.onclick = () => {
    const name = tools[Number(button.dataset.id)][0];
    open(
      name === "Nespresso Vertuo Pop" || name === "Double Espresso Dolce"
        ? coffee
        : mac,
      name,
    );
    center();
  };
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && root.hasAttribute("data-flying")) show(-1);
});
highlight(-1);
async function loadDesk() {
  // A fetch preload can download twice in WebKit. Share the actual bytes
  // with the scene so its artwork can load before the model arrives.
  const bytes = fetch("/uses/desk.glb").then((response) => {
    if (!response.ok) throw new Error(`Desk model returned ${response.status}`);
    return response.arrayBuffer();
  });
  const [, ready] = await Promise.all([
    bytes,
    import("./Scene/scene").then(({ mountScene }) =>
      mountScene(stage, bytes, changed, availability, (id, screen) => {
        if (id === mac && screen) return () => open(mac);
        const button = piece(id);
        if (button && id === current) return () => inspectPiece(button);
      }),
    ),
  ]);
  camera = ready;
  availability(true, true);
}

const preview = stage.querySelector<HTMLImageElement>(".desk-poster")!;
const intent = new AbortController();
function startDesk() {
  if (intent.signal.aborted) return;
  intent.abort();
  changed(current);
  loadDesk().catch((error) => {
    console.warn("Desk scene unavailable", error);
    availability(false);
  });
}
for (const event of ["pointerdown", "focusin", "pointerenter"]) {
  model.addEventListener(event, startDesk, { signal: intent.signal });
}
// Keep the still for data savers until they use the desk or dock.
if (!saveData()) {
  let visible = false;
  const loadIfVisible = () => {
    if (visible && !document.hidden) startDesk();
  };
  function schedule() {
    if (!visible || document.hidden || intent.signal.aborted) return;
    if (matchMedia("(min-width: 960px) and (pointer: fine)").matches) {
      startDesk();
      return;
    }
    preview.decode().catch(() => {}).then(() => {
      if (intent.signal.aborted) return;
      if ("requestIdleCallback" in window)
        requestIdleCallback(loadIfVisible, { timeout: 500 });
      else requestAnimationFrame(loadIfVisible);
    });
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  observer.observe(stage);
  intent.signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  document.addEventListener("visibilitychange", schedule, { signal: intent.signal });
}

// Sticky room controls can sit behind the list when tabbing backwards.
root.querySelector(".desk-room")!.addEventListener("focusin", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement) || !target.matches(":focus-visible"))
    return;
  const list = root.querySelector(".setup-sheet");
  if (
    list &&
    list.getBoundingClientRect().top < target.getBoundingClientRect().bottom
  )
    root.scrollIntoView({ block: "start", behavior: "instant" });
});
