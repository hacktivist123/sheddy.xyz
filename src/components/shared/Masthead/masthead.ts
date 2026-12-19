import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";
const index = document.querySelector<HTMLDialogElement>("#site-index")!;
document.querySelector<HTMLButtonElement>("#open-index")!.onclick = () => index.showModal();
index.onclick = (event) => {
  if (event.target instanceof Element && event.target.closest("a")) return index.close();
  if (event.target !== index) return;
  const rect = index.getBoundingClientRect();
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    index.close();
};
matchMedia("(max-width: 680px)").addEventListener("change", () =>
  index.close(),
);

for (const link of document.querySelectorAll<HTMLAnchorElement>(".mast nav a")) {
  const revealInk = () => {
    if (!motionOK()) return;
    gsap.fromTo(
      link.querySelector("path"),
      { strokeDashoffset: 150 },
      {
        strokeDashoffset: 0,
        duration: 0.24,
        ease: "power2.out",
        overwrite: true,
      },
    );
    gsap.fromTo(
      link.querySelector("span"),
      { y: -5 },
      {
        y: 0,
        duration: 0.23,
        overwrite: true,
      },
    );
  };
  link.onpointerenter = revealInk;
  link.onfocus = revealInk;
}

const signature = document.querySelector<HTMLAnchorElement>(".mast .brand")!;
let signing: gsap.core.Timeline;
function sign() {
  if (!motionOK() || signing?.isActive()) return;
  signing = gsap.timeline();
  signature.querySelectorAll("path").forEach((path, i) => {
    const length = path.getTotalLength();
    signing.fromTo(
      path,
      { strokeDasharray: length, strokeDashoffset: length },
      {
        strokeDashoffset: 0,
        duration: i ? 0.18 : 0.55,
        ease: "power2.out",
        clearProps: "strokeDashoffset,strokeDasharray",
      },
    );
  });
}
signature.onmouseenter = sign;
signature.onfocus = sign;
// Keep the signature still while ink reveals the next page.
if (!window.navigation?.activation?.from) sign();
