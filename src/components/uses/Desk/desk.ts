import { equipment } from "./Scene/equipment";
import { mountInspector } from "./inspect";
import { tools } from "@/data/uses";
import { mountDesktop } from "./Desktop/desktop";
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
const pieces = [...tray.querySelectorAll("button")];
const locate = [...root.querySelectorAll<HTMLButtonElement>("[data-locate]")];
const caption = root.querySelector<HTMLElement>(".desk-caption")!;
const action = caption.querySelector("button")!;
const desktop = mountDesktop(host, () => show(-1));
const inspector = mountInspector(host, () => show(-1));
let current = -1,
  failed = false;
let camera: ((id: number) => void) | undefined;
const piece = (id: number) =>
  pieces.find((b) => Number(b.dataset.piece) === id);
const coffee = equipment.findIndex((row) => row[3] === "CoffeeMug");
const mac = equipment.findIndex((row) => row[3] === "MacBookOpen");

function highlight(id: number) {
  for (const b of pieces)
    b.setAttribute("aria-pressed", String(Number(b.dataset.piece) === id));
  for (const b of locate)
    b.classList.toggle(
      "active",
      !model.hidden && Number(b.dataset.locate) === id,
    );
}
function changed(id: number) {
  if (model.hidden) return;
  current = id;
  highlight(id);
  const entry = equipment[id];
  caption.querySelector("strong")!.textContent = entry?.[1] ?? "The whole desk";
  caption.querySelector("p")!.textContent =
    entry?.[2] ??
    (failed
      ? "3D is unavailable. You can still explore the objects below."
      : camera
        ? ""
        : "Loading the desk…");
  action.hidden = !entry;
  action.textContent =
    id === mac
      ? "Open my Mac"
      : id === coffee
        ? "Make coffee"
        : piece(id)
          ? "Inspect object"
          : "Whole desk";
  action.onclick = () => (piece(id) ? open(id) : show(-1));
}
function closeDetails() {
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
  enterDetail(id);
  inspector.inspect({
    object: button.dataset.object!,
    name: button.dataset.name!,
    detail: equipment[id]?.[2],
    origin: button.querySelector("img")!.getBoundingClientRect(),
    openMac: id === mac ? () => open(mac) : undefined,
  });
}
function open(id: number, app?: string) {
  if (id !== mac && id !== coffee) return inspectPiece(piece(id)!);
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
  if (camera && !failed) camera(id);
  else changed(id);
  if (focus instanceof HTMLElement && tray.contains(focus)) return;
  if (!canvas.hidden) canvas.focus({ preventScroll: true });
  else piece(-1)?.focus({ preventScroll: true });
}
function availability(ready: boolean) {
  failed = !ready;
  canvas.hidden = !ready;
  stage.querySelector<HTMLElement>(".desk-glass")!.hidden = !ready;
  stage.querySelector<HTMLElement>(".desk-poster")!.hidden = ready;
  for (const b of locate) {
    const id = Number(b.dataset.locate);
    b.hidden = failed && !piece(id);
    b.textContent = ready ? "Find on desk" : "Open object";
    b.setAttribute("aria-label", b.textContent + " · " + equipment[id][1]);
  }
  if (model.hidden) return;
  if (ready) camera?.(current);
  else changed(-1);
}
function select(id: number) {
  if (failed && id >= 0) open(id);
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
  (model.hidden ? host : model).scrollIntoView({
    block: "center",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}
for (const b of locate)
  b.onclick = () => {
    select(Number(b.dataset.locate));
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
const hint = root.querySelector<HTMLElement>(".heading small")!;
for (const event of ["pointerdown", "keydown", "wheel"])
  root.addEventListener(event, () => (hint.style.visibility = "hidden"), {
    once: true,
    passive: true,
  });
changed(-1);
import("./Scene/scene")
  .then(({ mountScene }) =>
    mountScene(stage, changed, availability, (id) => {
      if (id !== mac && id !== coffee && (id !== current || !piece(id))) return;
      return () => open(id);
    }),
  )
  .then((choose) => {
    camera = choose;
    availability(true);
  })
  .catch((error) => {
    console.warn("Desk scene unavailable", error);
    availability(false);
  });
