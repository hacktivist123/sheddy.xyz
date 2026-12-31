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
const shadow = host.shadowRoot!;
const inside = (s: string) => shadow.querySelector<HTMLElement>(s)!;
const model = root.querySelector<HTMLElement>("#desk-model")!;
const stage = model.querySelector<HTMLElement>(".desk-scene")!;
const canvas = stage.querySelector("canvas")!;
const tray = root.querySelector<HTMLElement>(".desk-dock")!;
const pieces = [...tray.querySelectorAll("button")];
const locate = [...root.querySelectorAll<HTMLButtonElement>("[data-locate]")];
const caption = root.querySelector<HTMLElement>(".desk-caption")!;
const action = caption.querySelector("button")!;
const inspector = inside(".inspect"),
  desktop = inside(".desktop");
const select = mountInspector(
  host,
  mountDesktop(host, () => show(-1))
);
let current = -1,
  failed = false;
let camera: ((id: number) => void) | undefined;

const piece = (id: number) =>
  pieces.find((b) => Number(b.dataset.piece) === id);
function update(
  id: number,
  title: string,
  note: string,
  label: string,
  run: () => void
) {
  for (const b of pieces)
    b.setAttribute("aria-pressed", String(Number(b.dataset.piece) === id));
  for (const b of locate)
    b.classList.toggle(
      "active",
      !model.hidden && Number(b.dataset.locate) === id
    );
  caption.querySelector("strong")!.textContent = title;
  caption.querySelector("p")!.textContent = note;
  action.textContent = label;
  action.onclick = run;
}
function leaveScene() {
  model.hidden = true;
  host.hidden = false;
}
function closeObjects() {
  if (!desktop.hidden) inside(".return").click();
  if (!inspector.hidden) inside(".back").click();
}
function inspect(id: number) {
  leaveScene();
  closeObjects();
  if (id === -3) inside(".mac").focus({ preventScroll: true });
  else {
    const name = piece(id)!.getAttribute("aria-label")!;
    const button = inside('.object[data-name="' + name + '"]');
    button.click();
    if (!inspector.hidden) inside(".back").focus({ preventScroll: true });
  }
  syncObjects();
}
function syncObjects() {
  if (!model.hidden) return;
  const title = !desktop.hidden
    ? "MacBook Air"
    : inspector.hidden
    ? "Desk objects"
    : inspector.getAttribute("aria-label")!;
  const id = Number(
    pieces.find((b) => b.getAttribute("aria-label") === title)?.dataset.piece ??
      -3
  );
  const target = failed || id < 0 ? -1 : id;
  update(
    id,
    title,
    "",
    target >= 0 ? "Find on desk" : failed ? "Desk overview" : "3D desk",
    () => show(target)
  );
}
const observer = new MutationObserver(syncObjects);
for (const part of [inspector, desktop])
  observer.observe(part, {
    attributes: true,
    attributeFilter: ["hidden", "aria-label"],
  });
function changed(id: number) {
  if (model.hidden) return;
  current = id;
  const entry = equipment[id],
    standalone = id >= 0 && piece(id);
  const label =
    id < 0
      ? "See objects"
      : standalone
      ? entry[1] === "MacBook Air"
        ? "Open my Mac"
        : "Inspect object"
      : "Whole desk";
  update(id, entry?.[1] ?? "The whole desk", entry?.[2] ?? "", label, () =>
    id < 0 ? inspect(-3) : standalone ? inspect(id) : show(-1)
  );
}
function show(id: number) {
  const focus = document.activeElement;
  closeObjects();
  host.hidden = true;
  model.hidden = false;
  current = id;
  if (failed || !camera)
    update(
      id,
      "The whole desk",
      failed
        ? "3D is unavailable. You can still explore the objects."
        : "Loading the desk…",
      "See objects",
      () => inspect(-3)
    );
  else camera(id);
  if (focus instanceof HTMLElement && tray.contains(focus))
    focus.focus({ preventScroll: true });
  else if (!canvas.hidden) canvas.focus({ preventScroll: true });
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
  if (!model.hidden) {
    if (ready) camera?.(current);
    else show(-1);
  } else syncObjects();
}
for (const b of pieces) {
  const id = Number(b.dataset.piece);
  b.onclick = () =>
    id === -2 || (id >= 0 && (failed || (!model.hidden && id === current)))
      ? inspect(id)
      : show(id);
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
    const id = Number(b.dataset.locate);
    if (failed) inspect(id);
    else show(id);
    center();
  };
for (const button of root.querySelectorAll<HTMLButtonElement>(
  "#inventory [data-id]"
)) {
  button.onclick = () => {
    leaveScene();
    select(tools[Number(button.dataset.id)][0], button);
    syncObjects();
    center();
  };
}
const hint = root.querySelector<HTMLElement>(".heading small")!;
for (const event of ["pointerdown", "keydown", "wheel"])
  root.addEventListener(event, () => (hint.style.visibility = "hidden"), {
    once: true,
    passive: true,
  });
show(-1);
import("./Scene/scene")
  .then(({ mountScene }) => mountScene(stage, changed, availability))
  .then((choose) => {
    camera = choose;
    availability(true);
  })
  .catch((error) => {
    console.warn("Desk scene unavailable", error);
    availability(false);
  });
