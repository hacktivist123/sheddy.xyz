import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";

const file = document.querySelector<HTMLElement>(".working-file")!;
const tabs = [...file.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
const sheets = file.querySelectorAll<HTMLElement>(".sheet");

function select(index: number, animate = true) {
  tabs.forEach((tab, i) => {
    const selected = i === index;
    tab.tabIndex = selected ? 0 : -1;
    tab.setAttribute("aria-selected", String(selected));
    sheets[i].hidden = !selected;
  });
  if (animate && motionOK()) {
    gsap.fromTo(
      sheets[index],
      { opacity: 0.55, y: 5 },
      {
        opacity: 1,
        y: 0,
        duration: 0.2,
        ease: "power2.out",
        overwrite: true,
        clearProps: "opacity,transform",
      },
    );
  }
}
select(0, false);
file.querySelector<HTMLElement>(".file-tabs")!.hidden = false;
tabs.forEach((tab, i) => {
  tab.onclick = () => {
    if (tab.tabIndex !== 0) select(i);
  };
  tab.onkeydown = (event) => {
    const indices: Record<string, number> = {
      ArrowLeft: (i + tabs.length - 1) % tabs.length,
      ArrowRight: (i + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const index = indices[event.key];
    if (index === undefined) return;
    event.preventDefault();
    select(index);
    tabs[index].focus({ preventScroll: true });
  };
});

for (const details of file.querySelectorAll("details")) {
  const summary = details.querySelector("summary")!;
  const content = details.querySelector<HTMLElement>(".role-detail")!;
  summary.onclick = (event) => {
    if (!motionOK()) return;
    event.preventDefault();
    const height = details.offsetHeight;
    const opening = !details.open || details.dataset.closing === "true";
    details.dataset.closing = String(!opening);
    details.open = true;
    gsap.fromTo(
      details,
      { height },
      {
        height: opening
          ? summary.offsetHeight + content.offsetHeight + 1
          : summary.offsetHeight + 1,
        overwrite: true,
        duration: 0.24,
        ease: "power3.out",
        onComplete() {
          details.open = opening;
          delete details.dataset.closing;
          details.style.height = "";
        },
      },
    );
  };
}

const copy = document.querySelector<HTMLElement>("#copy-bio")!;
const bio = document.querySelector<HTMLElement>("#bio")!;
copy.hidden = false;
bio.hidden = true;
let feedback: ReturnType<typeof setTimeout>;
copy.onclick = async () => {
  clearTimeout(feedback);
  try {
    await navigator.clipboard.writeText(bio.textContent.trim());
    bio.hidden = true;
    copy.textContent = "Copied";
    feedback = setTimeout(() => (copy.textContent = "Copy bio"), 1800);
  } catch {
    bio.hidden = false;
    bio.focus();
    window.getSelection()?.selectAllChildren(bio);
  }
};
