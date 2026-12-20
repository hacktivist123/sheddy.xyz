import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { rotation } from "./Rotation/rotation";

export function scrollEffects(setTramReady: (ready: boolean) => void, mobile: boolean) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const context = gsap.context(() => {
    // Each phrase leaves at a slightly different speed. No pinning or scroll capture.
    gsap.to("#stage h1 > .line", {
      yPercent: (i) => [-24, -10, 8][i],
      ease: "none",
      scrollTrigger: {
        trigger: "#stage",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });

    for (const row of document.querySelectorAll(".essay")) {
      // Transform a parent-independent CSS property so hovering a cover
      // can still lift and straighten it mid-scroll.
      gsap.fromTo(
        row.querySelector(".book"),
        {
          "--offset": "32px",
          "--tilt": row.matches(":nth-of-type(even)") ? "9deg" : "-9deg",
        },
        {
          "--offset": "0px",
          "--tilt": "0deg",
          ease: "power2.out",
          scrollTrigger: {
            trigger: row,
            start: "top 98%",
            end: "center 70%",
            scrub: 0.2,
          },
        },
      );
    }

    // Use a separate transform layer from the horizontal drag gestures.
    gsap.fromTo(
      ".reel-window",
      { "--rise": "64px", "--lean": "4deg" },
      {
        "--rise": "0px",
        "--lean": "0deg",
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".reel-window",
          start: "top 97%",
          end: "top 44%",
          scrub: 0.25,
        },
      },
    );

    const stopFooter = mobile ? undefined : desktopFooter(setTramReady);
    // Font loading and inline changes can shift every section.
    const observer = new ResizeObserver(() => ScrollTrigger.refresh());
    observer.observe(document.querySelector(".canvas")!);
    const stopRotation = rotation();
    return () => {
      stopFooter?.();
      observer.disconnect();
      stopRotation();
    };
  });
  return () => context.revert();
}

function desktopFooter(setTramReady: (ready: boolean) => void) {
  const host = document.querySelector<HTMLElement>("#manchester")!;
  const footer = host.shadowRoot!;
  // Stop at the top of short screens so the whole postcard stays reachable.
  const distance = () => Math.min(host.offsetHeight, window.innerHeight);
  const syncTram = ({ progress }: ScrollTrigger) => setTramReady(progress >= 0.92);
  gsap.fromTo(
    host,
    { "--reveal": () => `-${distance() * 0.88}px` },
    {
      "--reveal": "0px",
      ease: "none",
      scrollTrigger: {
        trigger: host,
        start: "top bottom",
        end: () => "+=" + distance(),
        onUpdate: syncTram,
        onRefresh: syncTram,
        scrub: true,
        invalidateOnRefresh: true,
      },
    },
  );
  gsap.from(footer.querySelector(".stamp"), {
    y: -20,
    rotation: -13,
    scale: 1.14,
    duration: 0.46,
    ease: "back.out(1.6)",
    scrollTrigger: {
      trigger: host,
      start: () => "top bottom-=" + distance() * 0.87,
      once: true,
    },
  });
  // Browsers can focus a translated link while the page still covers it.
  function revealFocus({ target }: Event) {
    if (!(target instanceof Element)) return;
    if (!target.matches(":focus-visible")) return;
    const edge = host.getBoundingClientRect().top;
    const inset = parseFloat(
      getComputedStyle(footer.querySelector("footer")!).paddingTop,
    );
    if (target.getBoundingClientRect().top < edge + inset) {
      host.scrollIntoView({ block: "start", behavior: "instant" });
      ScrollTrigger.update();
    }
  }
  footer.addEventListener("focusin", revealFocus);
  return () => footer.removeEventListener("focusin", revealFocus);
}
