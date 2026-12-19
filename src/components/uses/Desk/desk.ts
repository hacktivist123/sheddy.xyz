import { mountInspector } from "./inspect";
import { tools } from "@/data/uses";
import { mountDesktop } from "./Desktop/desktop";
const root = document.querySelector<HTMLElement>(".uses")!;
const expand = root.querySelector<HTMLButtonElement>(".quick button");
if (expand) {
  const details = [...root.querySelectorAll<HTMLDetailsElement>("#inventory details")];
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
const select = mountInspector(host, mountDesktop(host));
for (const button of root.querySelectorAll<HTMLButtonElement>("#inventory [data-id]")) {
  button.onclick = () => {
    const name = tools[Number(button.dataset.id)][0];
    select(name, button);
    host.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
}
