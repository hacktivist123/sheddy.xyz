import { arrow } from "@/components/shared/arrow";
import { projects, workbenchPrints } from "@/data/work";
import { wordParts } from "@/lib/word-parts";
import { gsap } from "gsap";
export function initSelected(root: HTMLElement) {
  const n = projects.length;
  if (!n) {
    root.hidden = true;
    return;
  }
  const wrap = (i: number) => ((i % n) + n) % n;
  const number = (i: number) => String(i + 1).padStart(2, "0");
  const icon = workbenchPrints();
  const controls = projects
    .map(
      ([name, tag, , url, stock, ink], i) =>
        `<a class="sw-card" href="${url}" target="_blank" rel="noopener" draggable="false" data-project-name="${name}" data-project="${i}" style="--stock:${stock};--print:${ink}">
       <small>${number(i)} / ${tag}</small><strong>${wordParts(name).join("<wbr>")}</strong>${icon[i]}<span class="visually-hidden"> ${i + 1} of ${n}, opens in a new tab</span></a>`,
    )
    .join("");
  root.innerHTML = `<div class="sw-heading portfolio-heading"><h2>Selected <em>work.</em></h2>
    <div class="sw-tools"><button class="sw-shuffle" aria-label="Shuffle projects"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h2c6 0 8 12 14 12h2m-4-4 4 4-4 4M3 18h2c2 0 3.5-1.3 5-3.4M14 9c1.5-2 3-3 5-3h2m-4-4 4 4-4 4"/></svg> Shuffle</button><small></small></div></div>
    <div class="sw-fan" role="group" aria-label="Project cards">${controls}</div>
    <div class="sw-summary"><button type="button" aria-label="Previous project">${arrow("left")}</button>
    <div class="sw-caption" aria-live="polite" aria-atomic="true"><h3><a target="_blank" rel="noopener"><span></span></a></h3><p></p></div>
    <button type="button" aria-label="Next project">${arrow("right")}</button></div>`;
  const fan = root.querySelector<HTMLElement>(".sw-fan")!,
    cards = [...fan.children] as HTMLAnchorElement[];
  const shuffle = root.querySelector<HTMLElement>(".sw-shuffle")!;
  const caption = root.querySelector<HTMLElement>(".sw-caption")!,
    visit = caption.querySelector("a")!;
  const [previous, next] =
    root.querySelectorAll<HTMLButtonElement>(".sw-summary button");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active = -1,
    gap = 1,
    width = 1,
    target = 0,
    position = 0,
    velocity = 0,
    travel: gsap.core.Tween | undefined,
    drag: {
      id: number;
      start: number;
      last: number;
      time: number;
      origin: number;
      moving?: boolean;
    } | null;

  function describe(i: number) {
    if (i === active) return;
    const [name, , description, url] =
      projects[Number(cards[i].dataset.project)];
    root.querySelector<HTMLElement>(".sw-heading small")!.textContent =
      number(i) + " / " + number(n - 1);
    const parts = wordParts(name);
    visit.setAttribute("aria-label", `${name}, opens in a new tab`);
    visit.querySelector("span")!.replaceChildren(
      ...parts.flatMap((part, index) =>
        index ? [document.createElement("wbr"), part] : [part],
      ),
    );
    caption.querySelector("p")!.textContent = description;
    visit.href = url;
    visit.dataset.projectName = name;
    cards.forEach((el, j) => {
      if (i === j) el.setAttribute("aria-current", "true");
      else el.removeAttribute("aria-current");
      el.tabIndex = i === j ? 0 : -1;
    });
    if (active !== -1 && !reduced.matches)
      gsap.fromTo(
        caption,
        { y: 4, opacity: 0.7 },
        {
          y: 0,
          opacity: 1,
          ease: "power2.out",
          duration: 0.17,
          overwrite: true,
        },
      );
    active = i;
  }
  function paint() {
    cards.forEach((card, i) => {
      const d = wrap(i - position + n / 2) - n / 2,
        depth = Math.abs(d);
      const edge = Math.min(1, Math.max(0, depth - 2.4) / 0.55);
      const yaw = -12 * d;
      const x = d * gap * (1 + 0.017 * d * d);
      const scaleX = 1 + 0.05 * d * d;
      const scaleY = 1 + 0.024 * d * d;
      card.style.visibility = edge === 1 ? "hidden" : "visible";
      card.style.opacity = String(1 - edge);
      card.style.transform = `translate(-50%,-50%) translateX(${x}px) perspective(${width * 4.5}px) rotateY(${yaw}deg) scale(${scaleX},${scaleY})`;
    });
  }
  function resize() {
    fan.style.marginInline = `-${root.getBoundingClientRect().left}px`;
    width = cards[0].offsetWidth;
    gap = width + Math.max(6, width * 0.02);
    paint();
  }
  function settle() {
    travel?.kill();
    position = target;
    velocity = 0;
    paint();
    describe(wrap(target));
  }
  function select(index: number, shuffle = false) {
    travel?.kill();
    target = index;
    if (reduced.matches) return settle();
    if (shuffle) {
      // Roll through the same ordered strip, leaving a different card centred.
      velocity = 0;
      const roll = { position };
      travel = gsap.to(roll, {
        position: target,
        duration: 0.92,
        ease: "power3.inOut",
        onUpdate() {
          position = roll.position;
          paint();
        },
        onComplete: settle,
      });
      return;
    }
    const start = position,
      distance = target - start;
    const speed = Math.min(30, 14 + Math.abs(distance) * 1.9);
    const slope = Math.min(10, Math.max(-10, velocity));
    const c = slope - speed * distance;
    const clock = { s: 0 };
    // Critically damped motion. Another press starts from this frame's
    // position and velocity instead of queuing a new trip through the deck.
    travel = gsap.to(clock, {
      s: 0.46,
      duration: 0.46,
      ease: "none",
      onUpdate() {
        const t = clock.s,
          decay = Math.exp(-speed * t);
        position = target + (c * t - distance) * decay;
        velocity = (slope - speed * c * t) * decay;
        paint();
        describe(wrap(Math.round(position)));
      },
      onComplete: settle,
    });
  }
  function go(i: number) {
    select(
      Math.round(position) + wrap(i - Math.round(position) + n / 2) - n / 2,
    );
  }
  if (n === 1) {
    describe(0);
    paint();
    root.querySelector(".sw-tools")?.remove();
    previous.remove();
    next.remove();
    return;
  }
  const stepFrom = () =>
    Math.abs(target - position) > 1.5 ? Math.round(position) : target;
  previous.onclick = () => select(stepFrom() - 1);
  next.onclick = () => select(stepFrom() + 1);
  let lastWheel = -Infinity;
  let distance = 0;
  let stepped = false;
  fan.onwheel = (e) => {
    if (drag || e.ctrlKey || e.metaKey || e.altKey) return;
    const shifted = e.shiftKey && !e.deltaX;
    if (!shifted && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? gap : 1;
    const delta = (shifted ? e.deltaY : e.deltaX) * unit;
    if (!delta) return;
    e.preventDefault();
    if (e.timeStamp - lastWheel > 140 || delta * distance < 0) {
      distance = 0;
      stepped = false;
    }
    lastWheel = e.timeStamp;
    distance += delta;
    if (stepped || Math.abs(distance) < 26) return;
    stepped = true;
    select(stepFrom() + Math.sign(distance));
    if (fan.contains(document.activeElement))
      cards[wrap(target)].focus({ preventScroll: true });
  };
  root.onkeydown = (e) => {
    if (
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
    )
      return;
    e.preventDefault();
    go(
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? n - 1
          : wrap(stepFrom() + (e.key === "ArrowRight" ? 1 : -1)),
    );
    if (e.target instanceof HTMLAnchorElement && cards.includes(e.target)) {
      settle();
      cards[wrap(target)].focus({ preventScroll: true });
    }
  };
  // Pointer capture normally retargets the click to the strip. Also guard
  // browsers that send the release click to the original link.
  let dragged = false;
  fan.onclick = (event) => {
    if (dragged && event.detail > 0) event.preventDefault();
  };
  fan.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    dragged = travel?.isActive() ?? false;
    if (dragged) {
      target = Math.round(position);
      settle();
    }
    drag = {
      id: e.pointerId,
      start: e.clientX,
      last: e.clientX,
      time: e.timeStamp,
      origin: position,
    };
  };
  fan.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.start;
    if (!drag.moving) {
      if (Math.abs(dx) < 6) return;
      dragged = drag.moving = true;
      fan.setPointerCapture(e.pointerId);
      travel?.kill();

      drag.origin = position;
    }
    const dt = e.timeStamp - drag.time;
    if (dt > 0) velocity = ((drag.last - e.clientX) * 1000) / (gap * dt);
    drag.time = e.timeStamp;
    drag.last = e.clientX;
    const nextPosition = drag.origin - dx / gap;
    position = reduced.matches ? Math.round(nextPosition) : nextPosition;
    paint();
    describe(wrap(Math.round(position)));
  };
  fan.onpointerup =
    fan.onpointercancel =
    fan.onlostpointercapture =
      (e) => {
        if (e.type === "lostpointercapture" && e.target !== fan) return;
        if (e.pointerId !== drag?.id) return;
        if (drag.moving) {
          if (e.timeStamp - drag.time > 90 || e.type !== "pointerup")
            velocity = 0;
          const projected =
            position + Math.max(-0.58, Math.min(0.58, velocity * 0.1));
          select(Math.round(projected));
        }
        if (dragged && fan.contains(document.activeElement))
          cards[wrap(target)].focus({ preventScroll: true });
        drag = null;
      };
  shuffle.onclick = () => {
    drag = null;
    const step = 1 + Math.floor(Math.random() * (n - 1));
    select(Math.round(position) + n + step, true);
  };
  function adapt() {
    if (reduced.matches) {
      settle();
      gsap.set(caption, { clearProps: "transform,opacity" });
    }
  }
  resize();
  describe(0);
  adapt();
  const observer = new ResizeObserver(resize);
  observer.observe(root.parentElement!, { box: "border-box" });
  reduced.addEventListener("change", adapt);
  return () => {
    observer.disconnect();
    travel?.kill();
    gsap.killTweensOf(caption);
    reduced.removeEventListener("change", adapt);
    root.onkeydown = null;
    root.replaceChildren();
  };
}
