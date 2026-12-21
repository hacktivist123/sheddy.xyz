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
      ([name, tag, , , stock, ink], i) =>
        `<button type="button" class="sw-card" data-project="${i}" style="--stock:${stock};--print:${ink}">
       <small>${number(i)} / ${tag}</small><strong>${wordParts(name).join("<wbr>")}</strong>${icon[i]}</button>`,
    )
    .join("");
  root.innerHTML = `<div class="sw-heading"><h2>Selected <em>work.</em></h2>
    <div class="sw-tools"><button class="sw-shuffle" aria-label="Shuffle projects"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h2c6 0 8 12 14 12h2m-4-4 4 4-4 4M3 18h2c2 0 3.5-1.3 5-3.4M14 9c1.5-2 3-3 5-3h2m-4-4 4 4-4 4"/></svg> Shuffle</button><small></small></div></div>
    <div class="sw-fan" role="group" aria-label="Project cards">${controls}</div>
    <div class="sw-summary"><button type="button" aria-label="Previous project">${arrow("left")}</button>
    <div class="sw-caption" aria-live="polite" aria-atomic="true"><h3><span></span></h3><p></p><a target="_blank" rel="noopener"></a></div>
    <button type="button" aria-label="Next project">${arrow("right")}</button></div>`;
  const fan = root.querySelector<HTMLElement>(".sw-fan")!,
    cards = [...fan.children] as HTMLButtonElement[];
  const shuffle = root.querySelector<HTMLElement>(".sw-shuffle")!;
  const caption = root.querySelector<HTMLElement>(".sw-caption")!,
    visit = caption.querySelector("a")!;
  const [previous, next] =
    root.querySelectorAll<HTMLButtonElement>(".sw-summary button");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active = -1,
    gap = 1,
    width = 1,
    clearance = 1,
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
    } | null,
    entered = false;
  const spread = { value: 0 };
  function describe(i: number) {
    if (i === active) return;
    const [name, , description, url] =
      projects[Number(cards[i].dataset.project)];
    root.querySelector<HTMLElement>(".sw-heading small")!.textContent =
      number(i) + " / " + number(n - 1);
    const heading = caption.querySelector("h3 span")!;
    const parts = wordParts(name);
    heading.replaceChildren(...parts.flatMap((part, index) =>
      index ? [document.createElement("wbr"), part] : [part],
    ));
    caption.querySelector("p")!.textContent = description;
    visit.textContent = "Open " + name;
    visit.insertAdjacentHTML(
      "beforeend",
      '<svg aria-hidden="true" width="18" height="18" style="margin-left:7px;vertical-align:middle;flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18M12 3C7 8 7 16 12 21C17 16 17 8 12 3M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0"/></svg>',
    );
    visit.href = url;
    visit.dataset.projectName = name;
    cards.forEach((el, j) => {
      el.setAttribute("aria-pressed", String(i === j));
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
      // Pass the far card behind the middle of the deck on wraparound.
      const edge = Math.min(1, Math.max(0, depth - 2) * 2);
      const open = spread.value;
      const side = Math.sign(d);
      // At the crossing the two fronts are one card width apart, so changing
      // the layer order never cuts through either illustration.
      const cross = depth < 1 ? Math.sin(Math.PI * depth) ** 2 : 0;
      const separation =
        Math.max(0, width * clearance * 1.04 - gap) * 0.5 * cross;
      const x =
        d * 4 * (1 - open) + (d * gap * (1 - edge) + side * separation) * open;
      const y =
        (depth * depth * 3.8 + depth * 2 - 24 * edge) * open +
        depth * (1 - open) * 1.4 -
        cross * 4.5 * open;
      const angle = d * (2.1 * (1 - open) + 10 * open * (1 - edge));
      const scale = 1 - depth * 0.027 - cross * (1.013 - clearance);
      card.style.zIndex = String(Math.round((3 - depth) * 1000));
      card.style.visibility = depth >= 2.5 ? "hidden" : "visible";
      card.style.opacity = String(1 - Math.min(1, edge * 2.4));
      card.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}%,0) rotate(${angle}deg) scale(${scale})`;
    });
  }
  function resize() {
    width = cards[0].offsetWidth;
    clearance = Math.min(1, fan.clientWidth / (2.23 * width));
    gap = fan.clientWidth * (fan.clientWidth < 590 ? 0.202 : 0.15);
    paint();
  }
  function unfold() {
    entered = true;
    gsap.killTweensOf(spread);
    if (reduced.matches) {
      spread.value = 1;
      paint();
      return;
    }
    gsap.to(spread, {
      value: 1,
      duration: 0.72,
      ease: "power3.inOut",
      onUpdate: paint,
    });
  }
  function finishEntrance() {
    entered = true;
    gsap.killTweensOf(spread);
    spread.value = 1;
    paint();
  }
  function settle() {
    travel?.kill();
    position = target;
    velocity = 0;
    paint();
    describe(wrap(target));
  }
  function select(index: number) {
    travel?.kill();
    gsap.killTweensOf(spread);
    target = index;
    if (!entered) unfold();
    else if (spread.value < 1)
      gsap.to(spread, {
        value: 1,
        duration: 0.21,
        ease: "power2.out",
        overwrite: true,
        onUpdate: paint,
      });
    if (reduced.matches) return settle();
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
    select(target + wrap(i - target + n / 2) - n / 2);
  }
  if (n === 1) {
    describe(0);
    paint();
    root.querySelector(".sw-tools")?.remove();
    previous.remove();
    next.remove();
    cards[0].disabled = true;
    return;
  }
  previous.onclick = () => select(target - 1);
  next.onclick = () => select(target + 1);
  cards.forEach((card) => {
    card.onclick = () => go(cards.indexOf(card));
  });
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
          : wrap(target + (e.key === "ArrowRight" ? 1 : -1)),
    );
    if (e.target instanceof HTMLButtonElement && cards.includes(e.target))
      cards[wrap(target)].focus({ preventScroll: true });
  };
  fan.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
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
      drag.moving = true;
      fan.setPointerCapture(e.pointerId);
      travel?.kill();
      finishEntrance();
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
        if (e.pointerId !== drag?.id) return;
        if (drag.moving) {
          if (e.timeStamp - drag.time > 90 || e.type !== "pointerup")
            velocity = 0;
          const projected =
            position + Math.max(-0.58, Math.min(0.58, velocity * 0.1));
          select(Math.round(projected));
        }
        drag = null;
      };
  function deal() {
    const front = cards[active];
    const previousOrder = cards.slice();
    // Reserve the lead for a different project, then shuffle the rest.
    const lead = wrap(active + 1 + Math.floor(Math.random() * (n - 1)));
    [cards[0], cards[lead]] = [cards[lead], cards[0]];
    for (let i = n - 1; i > 1; i--) {
      const j = 1 + Math.floor(Math.random() * i);
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    // A rotation alone would leave the same neighbours around each card.
    const offset = previousOrder.indexOf(cards[0]);
    if (
      n > 2 &&
      cards.every((card, i) => card === previousOrder[wrap(i + offset)])
    ) {
      [cards[1], cards[2]] = [cards[2], cards[1]];
    }
    cards.forEach((card, i) => {
      card.querySelector("small")!.textContent =
        number(i) + " / " + projects[Number(card.dataset.project)][1];
    });
    target = position = 0;
    active = -1;
    describe(0);
    if (document.activeElement === front)
      cards[0].focus({ preventScroll: true });
    paint();
  }
  shuffle.onclick = () => {
    drag = null;
    settle();
    entered = true;
    gsap.killTweensOf(spread);
    if (reduced.matches) return deal();
    gsap.to(spread, {
      value: 0,
      duration: 0.235,
      ease: "power2.inOut",
      onUpdate: paint,
      onComplete() {
        deal();
        gsap.to(spread, {
          value: 1,
          duration: 0.46,
          ease: "power3.out",
          onUpdate: paint,
        });
      },
    });
  };
  function adapt() {
    if (reduced.matches) {
      finishEntrance();
      settle();
      gsap.set(caption, { clearProps: "transform,opacity" });
    }
  }
  resize();
  describe(0);
  adapt();
  const observer = new ResizeObserver(resize);
  observer.observe(fan);
  reduced.addEventListener("change", adapt);
  const entrance = new AbortController();
  function checkEntrance() {
    if (!entered && fan.getBoundingClientRect().top > innerHeight * 0.82) return;
    entrance.abort();
    if (!entered) unfold();
  }
  for (const event of ["scroll", "resize"]) {
    window.addEventListener(event, checkEntrance, { passive: true, signal: entrance.signal });
  }
  checkEntrance();
  return () => {
    entrance.abort();
    observer.disconnect();
    travel?.kill();
    gsap.killTweensOf([spread, caption]);
    reduced.removeEventListener("change", adapt);
    root.onkeydown = null;
    root.replaceChildren();
  };
}
