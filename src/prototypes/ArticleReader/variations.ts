export {};

const $ = <E extends Element = HTMLElement>(s: string) =>
  document.querySelector<E>(s)!;
const all = <E extends Element = HTMLElement>(s: string) => [
  ...document.querySelectorAll<E>(s),
];
const body = document.body;
const menu = $("#views");
const choices = all<HTMLButtonElement>("#views button");
const player = $(".player");
const toggle = $<HTMLButtonElement>("#compare button");
const names = [
  "Voice and speed",
  "Reading voice",
  "Listen along",
  "Playback",
  "Audio notes",
  "Listen",
];

function switchView(view: string) {
  const anchor = all(".prose > :not(.citation,.approval)").find(
    (node) => node.getBoundingClientRect().bottom > 0,
  );
  const y = anchor?.getBoundingClientRect().top;
  body.dataset.view = view;
  const button = choices[Number(view)];
  toggle.textContent =
    "0" + view + "   " + button.lastChild!.textContent + "  ⌃";
  choices.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  $(".panel-title strong").textContent = names[Number(view)];
  if (view === "3" || view === "4") $(".reader nav").before(player);
  else $(".audio-home").after(player);
  const url = new URL(location.href);
  url.searchParams.set("view", view);
  history.replaceState(null, "", url);
  if (anchor && y !== undefined && y <= 100 && scrollY > 0)
    window.scrollBy({
      top: anchor.getBoundingClientRect().top - y,
      behavior: "instant",
    });
  if (menu.matches(":popover-open")) menu.hidePopover();
}
choices.forEach((b) => (b.onclick = () => switchView(b.value)));
switchView(body.dataset.view ?? "1");
