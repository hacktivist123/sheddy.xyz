import { showLoading } from "@/components/shared/loading";
import { THEME_CHANGE_EVENT } from "@/lib/theme";
import { manchesterWeather } from "./weather";
import { gsap } from "gsap";
export function postcard() {
  const root = document.getElementById("manchester")!.shadowRoot!;
  const city = (m: boolean, night: boolean) => {
    const ink = "var(--bridge)",
      back = "var(--far)",
      mid = "var(--mid)",
      lit = "var(--lit)",
      gold = "var(--train)";
    const rep = (n: number, fn: (index: number) => string) =>
        Array.from({ length: n }, (_, k) => fn(k)).join(""),
      rect = (x: number, y: number, w: number, h: number, c: string) =>
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        w +
        '" height="' +
        h +
        '" fill="' +
        c +
        '"/>',
      circle = (x: number, y: number, r: number, c: string) =>
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        r +
        '" fill="' +
        c +
        '"/>',
      win = (
        x: number,
        y: number,
        w: number,
        h: number,
        dx: number,
        dy: number,
        c: string,
      ) =>
        rep(w, (i) =>
          rep(h, (j) =>
            rect(
              x + dx * i,
              y + dy * j,
              dx * 0.45,
              dy * 0.55,
              night && (i * 7 + j * 5) % 6 === 1 ? lit : c,
            ),
          ),
        );
    let art =
      (night
        ? '<path d="M825 34 A59 59 0 1 0 868 103 A53 53 0 0 1 825 34Z" fill="var(--orb)"/>'
        : circle(810, 74, 53, "var(--orb)")) +
      (night
        ? rep(72, (i) =>
            Math.abs(((i * 153) % 1280) - 810) < 62
              ? ""
              : circle(
                  (i * 153) % 1280,
                  (i * 47) % 135,
                  i % 3 === 0 ? 1.7 : 1,
                  "#fff9dc",
                ),
          )
        : '<path d="M520 60q8-8 17 0q5-10 18-11M571 36q8-6 15 1q4-9 12-9M740 55q6-5 12 1q3-7 9-8" stroke="' +
          ink +
          '" stroke-width="2" fill="none"/>');
    art = '<g class="celestial">' + art + '</g><g class="sky-weather"></g>';
    art += rep(38, (i) => rect(i * 35, 172 - ((i * 31) % 69), 36, 160, back));
    art +=
      rect(237, 50, 67, 191, mid) +
      rect(228, 46, 79, 9, ink) +
      rect(244, 13, 3, 33, ink) +
      rect(239, 57, 9, 155, back) +
      win(252, 63, 5, 14, 10, 10, back);
    art += rep(4, (i) => {
      let x = 872 + i * 64,
        y = [68, 24, 83, 48][i];
      return (
        rect(x, y, 57, 220, mid) +
        rect(x, y, 12, 218, back) +
        win(x + 17, y + 8, 4, 14, 10, 11, back)
      );
    });
    art +=
      rect(486, 97, 40, 115, mid) +
      '<path d="M481 95L505 13L531 95Z M480 100V70l9 30M522 100l8-30v30" fill="' +
      ink +
      '"/>' +
      circle(506, 112, 13, ink) +
      circle(506, 112, 10, lit) +
      '<path d="M506 105v8l5 3" fill="none" stroke="' +
      ink +
      '" stroke-width="2"/>';
    art += rep(14, (i) => {
      let x = i * 99,
        y = 167 - ((i * 19) % 38);
      return (
        rect(x, y, 97, 112, mid) +
        rect(x, y, 97, 5, ink) +
        rect(x + 14, y - 18, 9, 19, mid) +
        win(x + 7, y + 12, 6, 4, 15, 14, back)
      );
    });
    art +=
      rect(0, 219, 1280, 81, ink) +
      rep(
        13,
        (i) =>
          '<path d="M' +
          (i * 106 - 50) +
          ' 300v-17a43 43 0 0 1 86 0v17Z" fill="' +
          mid +
          '"/>',
      ) +
      rect(0, 224, 1280, 3, mid);
    art += rep(3, (i) => {
      let x = 348 + i * 320;
      return (
        '<path d="M' +
        x +
        ' 215q160-195 320 0" stroke="' +
        ink +
        '" stroke-width="7" fill="none"/>' +
        rep(15, (j) => {
          let h = 390 * ((j + 1) / 16) * (1 - (j + 1) / 16);
          return rect(x + (j + 1) * 20, 215 - h, 2, h, ink);
        })
      );
    });
    art +=
      rect(0, 214, 1280, 6, ink) +
      rep(35, (i) => rect(i * 38, 207, 2, 9, ink)) +
      rect(0, 206, 1280, 2, ink);
    art +=
      '<g class="tram"><path d="M687 176l-16 -12 22-10 19 10-16 12" stroke="' +
      ink +
      '" stroke-width="3" fill="none"/>' +
      rect(612, 174, 181, 37, ink) +
      rect(614, 176, 177, 32, gold) +
      rep(12, (i) => rect(619 + i * 14, 180, 11, 17, i % 4 ? ink : lit)) +
      rect(616, 198, 175, 3, lit) +
      circle(786, 204, 3, lit) +
      "</g>";
    art += rep(7, (i) => {
      let x = i * 214 + 53;
      return (
        rect(x, 128, 4, 98, ink) +
        circle(x + 2, 126, 8, ink) +
        circle(x + 2, 126, 5, lit)
      );
    });
    art += rep(13, (i) => {
      let x = i < 6 ? i * 33 : 1280 - (i - 6) * 31;
      return (
        circle(x, 236 - ((i * 29) % 50), 34 + (i % 3) * 9, ink) +
        rect(x - 3, 213, 8, 84, ink)
      );
    });
    art += rect(0, 288, 1280, 12, ink) + '<g class="precipitation"></g>';
    return (
      '<svg width="' +
      (m ? 390 : 1280) +
      '" height="' +
      (m ? 196 : 300) +
      '" viewBox="' +
      (m ? "390 0 597 300" : "0 0 1280 300") +
      '">' +
      art +
      "</svg>"
    );
  };
  const q = <E extends Element = HTMLElement>(s: string) =>
      root.querySelector<E>(s)!,
    scene = q(".scene"),
    rm = matchMedia("(prefers-reduced-motion: reduce)");
  scene.innerHTML =
    city(false, true) +
    city(false, false).replace("<svg ", '<svg class="sunny" ');
  const weather = manchesterWeather(root, rm);
  const edge = document.getElementById("postcard-edge");
  const trams = root.querySelectorAll<HTMLElement>(".tram");
  let ride: gsap.core.Tween | undefined,
    visible = false,
    weatherNear = false,
    prefetch = false,
    revealed = false;
  function sync() {
    const playing = visible && revealed && !document.hidden;
    const nearby = edge ? weatherNear : visible;
    weather(
      edge ? nearby && !document.hidden : playing,
      (prefetch || nearby) && !document.hidden,
    );
    if (playing) ride?.resume();
    else ride?.pause();
  }
  function replay() {
    ride?.kill();
    if (rm.matches) {
      gsap.set(trams, { x: 0 });
      return;
    }
    const small = innerWidth <= 660;
    ride = gsap.fromTo(
      trams,
      { x: small ? -248 : -480 },
      {
        x: 0,
        ease: "power1.out",
        duration: small ? 2.3 : 3.2,
        paused: true,
      },
    );
    sync();
  }
  // On short screens the skyline can still be below the fold after the reveal.
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.75;
      sync();
    },
    { threshold: 0.75 },
  ).observe(scene);
  // Fetch as In rotation enters, so the forecast can arrive before the reveal.
  new IntersectionObserver(([entry]) => {
    prefetch = entry.isIntersecting;
    sync();
  }).observe(document.getElementById("rotation") ?? q("#clock"));
  // The sticky skyline can intersect behind the entire homepage. Follow the
  // normal-flow edge instead, even when jumping straight to the bottom.
  if (edge) {
    new IntersectionObserver(
      ([entry]) => {
        weatherNear = entry.isIntersecting;
        sync();
      },
      { rootMargin: `${document.documentElement.scrollHeight}px 0px 180px` },
    ).observe(edge);
  }
  document.addEventListener("visibilitychange", sync);
  rm.onchange = () => {
    replay();
    sync();
  };
  scene.onclick = replay;
  replay();
  function cancelMark() {
    if (!rm.matches)
      gsap.fromTo(
        root.querySelectorAll<HTMLElement>(".stamp g:last-child"),
        { opacity: 0, scale: 1.6, rotation: -12, transformOrigin: "50% 50%" },
        {
          opacity: 1,
          scale: 1,
          rotation: 0,
          duration: 0.25,
          ease: "back.out(1.35)",
          overwrite: true,
        },
      );
  }
  q(".stamp").onclick = cancelMark;
  const palettes = [
    [
      "#f7f4ea",
      "#254c48",
      "#cddbd4",
      "#93b1a3",
      "#f7f4ea",
      "#d98750",
      "#f2bd7a",
      "#f6ddbb",
    ],
    [
      "#ebeaf3",
      "#273650",
      "#a9b3cb",
      "#697f9e",
      "#ffdc98",
      "#ffbe62",
      "#fff7db",
      "#e7c6bf",
    ],
    [
      "#304d61",
      "#132936",
      "#638899",
      "#406377",
      "#cad8cd",
      "#f4a555",
      "#ffcf88",
      "#8cb7c9",
    ],
    [
      "#111d32",
      "#091223",
      "#42618b",
      "#24395b",
      "#ffd28c",
      "#ffce76",
      "#f3edcf",
      "#465975",
    ],
  ];
  function paint(dark: boolean, night: boolean, initial: boolean) {
    const f = q("footer"),
      colors = palettes[2 * Number(dark) + Number(night)],
      styles: Record<string, string> = {};
    ["sky", "bridge", "far", "mid", "lit", "train", "orb", "haze"].forEach(
      (key, i) => (styles["--" + key] = colors[i]),
    );
    f.classList.toggle("light", !dark);
    f.classList.toggle("day", !night);
    gsap.to(f, {
      ...styles,
      duration: initial || rm.matches ? 0 : 0.48,
      ease: "power2.inOut",
      overwrite: true,
    });
  }

  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/London",
    hour12: true,
    hour: "numeric",
    minute: "2-digit",
  });
  function refresh(initial = false) {
    const now = new Date(),
      day = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86400000;
    const angle = (2 * Math.PI * (day - 81)) / 365;
    const declination = 0.4091 * Math.sin(angle),
      lat = 0.9338;
    const daylight =
      (12 / Math.PI) *
      Math.acos(
        (Math.sin(-0.01454) - Math.sin(lat) * Math.sin(declination)) /
          (Math.cos(lat) * Math.cos(declination)),
      );
    const noon =
      12.15 -
      (9.87 * Math.sin(2 * angle) -
        7.53 * Math.cos(angle) -
        1.5 * Math.sin(angle)) /
        60;
    const dark = document.documentElement.classList.contains("dark");
    const night =
      Math.abs(now.getUTCHours() + now.getUTCMinutes() / 60 - noon) > daylight;
    q("time").textContent = clock.format(now);
    paint(dark, night, initial);
  }
  refresh(true);
  window.addEventListener(THEME_CHANGE_EVENT, () => refresh(true));
  setInterval(() => {
    refresh();
    sync();
  }, 30000);

  q("#back").onclick = (event) => {
    if (event.detail === 0)
      document.querySelector<HTMLElement>(".skip-link")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: rm.matches ? "instant" : "smooth" });
  };

  const dlg = q<HTMLDialogElement>("#compose"),
    form = q<HTMLFormElement>("#note"),
    paper = q("#paper"),
    message = q<HTMLTextAreaElement>("#message"),
    receipt = q("#receipt");
  let chosen = 0,
    posting = false,
    lastBody: string | undefined,
    requestId: string;
  const designs = [
    [
      "Manchester bee",
      "#f4b548",
      '<g transform="translate(40 42) scale(.77) translate(-175 -81)">' +
        q(".stamp svg g").outerHTML +
        "</g>",
    ],
    [
      "Tram",
      "#8bc4ad",
      '<rect x="15" y="19" width="50" height="46" rx="7" fill="#263749"/><path d="M30 19L40 11L50 19M20 71L29 62M60 71L51 62" fill="none" stroke="#263749" stroke-width="3"/><rect x="20" y="27" width="40" height="21" rx="3" fill="#fff0ca"/><circle cx="25" cy="56" r="3" fill="gold"/><circle cx="55" cy="56" r="3" fill="gold"/>',
    ],
    [
      "Moon",
      "#314972",
      '<path fill="#ffdf92" d="M44 15a27 27 0 1 0 21 39A29 29 0 0 1 44 15"/><path fill="white" d="M56 18l2 8 7 2-7 2-2 8-2-8-7-2 7-2z"/>',
    ],
  ];
  function design() {
    const [name, color, art] = designs[chosen],
      svg =
        '<svg aria-hidden="true" viewBox="0 0 80 96"><rect x="2" y="2" width="76" height="92" stroke="#c1b79f" stroke-dasharray="3 3" fill="#fffdf3"/><rect x="6" y="6" width="68" height="84" fill="' +
        color +
        '"/>' +
        art +
        '<text x="40" y="85" font-size="8" font-family="monospace" text-anchor="middle" fill="' +
        (chosen === 2 ? "white" : "#172638") +
        '">MCR · 01</text></svg>';
    q<HTMLButtonElement>("#pick").setAttribute(
      "aria-description",
      "Current stamp: " + name,
    );
    for (let sel of ["#pick b", "#packet b", "#souvenir"])
      q(sel).innerHTML = svg;
  }
  design();
  q<HTMLButtonElement>("#pick").onclick = () => {
    chosen = (chosen + 1) % 3;
    design();
    if (!rm.matches)
      gsap.from(root.querySelectorAll<SVGSVGElement>("#pick b svg"), {
        scale: 0.8,
        rotation: -15,
        duration: 0.25,
        ease: "back.out(1.6)",
      });
  };
  function openForm() {
    if (posting) return;
    receipt.hidden = true;
    form.hidden = false;
    form.inert = false;
    gsap.set([paper, q("#imprint")], { clearProps: "all" });
    if (!dlg.open) {
      dlg.showModal();
      document.body.classList.add("composing");
    }
    if (!rm.matches)
      gsap.fromTo(
        paper,
        { y: 26, opacity: 0, rotation: -2, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          rotation: 0,
          duration: 0.32,
          ease: "power3.out",
          overwrite: true,
        },
      );
    if (innerWidth > 540) message.focus();
    else q<HTMLButtonElement>("#cancel").focus();
  }
  q("#edit").onclick = openForm;
  dlg.addEventListener("keydown", (e) => e.stopPropagation());
  dlg.oncancel = (e) => {
    if (posting) e.preventDefault();
  };
  q<HTMLButtonElement>("#cancel").onclick = () => dlg.close();
  dlg.onclick = (e) => {
    if (e.target === dlg && !posting) dlg.close();
  };
  const updateCount = () => {
    message.setCustomValidity("");
    q(".count").textContent = message.value.length + " / 600";
  };
  q("#finish").onclick = () => {
    dlg.close();
  };
  function complete() {
    form.reset();
    updateCount();
    lastBody = undefined;
    setSending(false);
    dlg.classList.remove("posting");
    q("#delivery").hidden = true;
    form.hidden = true;
    receipt.hidden = false;
    gsap.set(paper, { clearProps: "all" });
    if (!rm.matches) gsap.from(paper, { opacity: 0, y: 10, duration: 0.25 });
    q("#finish").focus();
  }
  const inputs = [
      message,
      q<HTMLInputElement>("#sender"),
      q<HTMLInputElement>("#reply"),
    ],
    tip = q("#tip");
  message.oninput = updateCount;
  type Field = HTMLTextAreaElement | HTMLInputElement;
  let active: Field | null = null;
  function errorFor(el: Field) {
    if (!el.value.trim())
      return el === message
        ? "Write a note first."
        : el === inputs[1]
          ? "Add your name."
          : "Add your email so I can reply.";
    if (
      el === inputs[2] &&
      (!el.validity.valid || !/^\S+@[^@\s]+\.[^@\s.]+$/.test(el.value.trim()))
    )
      return "Use an address like you@example.com.";
    return "";
  }
  function dismiss() {
    if (active) {
      active.removeAttribute("aria-invalid");
      active.removeAttribute("aria-describedby");
    }
    active = null;
    tip.hidden = true;
  }
  function explain(el: Field) {
    dismiss();
    active = el;
    el.parentElement!.append(tip);
    tip.querySelector("span")!.textContent = errorFor(el);
    tip.hidden = false;
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("aria-describedby", "tip");
    el.focus({ preventScroll: true });
    const a = dlg.getBoundingClientRect(),
      b = tip.getBoundingClientRect();
    if (b.bottom > a.bottom) dlg.scrollTop += b.bottom - a.bottom + 16;
    if (el.getBoundingClientRect().top < a.top)
      dlg.scrollTop -= a.top - el.getBoundingClientRect().top + 28;
  }
  inputs.forEach((el) => {
    el.addEventListener("input", () => {
      if (el === active) {
        let why = errorFor(el);
        if (!why) dismiss();
        else tip.querySelector("span")!.textContent = why;
      }
    });
    el.addEventListener("focus", () => {
      if (active && el !== active) dismiss();
    });
  });
  dlg.addEventListener("close", () => {
    dismiss();
    document.body.classList.remove("composing");
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && active) {
      e.preventDefault();
      dismiss();
    }
  });
  const status = q("#send-status");
  function setSending(busy: boolean) {
    posting = busy;
    for (const el of [
      ...inputs,
      q<HTMLButtonElement>("#cancel"),
      q<HTMLButtonElement>("#pick"),
      q<HTMLButtonElement>("#post"),
    ])
      el.disabled = busy;
    if (busy) showLoading(status, "Sending postcard");
    else status.textContent = "";
  }
  form.addEventListener("input", () => {
    status.textContent = "";
    q("#post span").textContent = "Send postcard";
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (posting) return;
    const invalid = inputs.find(errorFor);
    if (invalid) {
      explain(invalid);
      return;
    }
    dismiss();
    const body = JSON.stringify({
      message: message.value.trim(),
      name: q<HTMLInputElement>("#sender").value.trim(),
      email: q<HTMLInputElement>("#reply").value.trim(),
      website: q<HTMLInputElement>("#website").value,
      stamp: designs[chosen][0],
    });
    setSending(true);
    try {
      // A retry after a lost response must not send the same note twice.
      if (lastBody !== body) {
        requestId = crypto.randomUUID();
        lastBody = body;
      }
      const response = await fetch(form.action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": requestId,
        },
        body,
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok || (await response.json()).sent !== true) {
        throw new Error("Unconfirmed delivery");
      }
    } catch {
      setSending(false);
      status.textContent =
        "Couldn’t confirm delivery. Your note is still here.";
      q("#post span").textContent = "Try again";
      q<HTMLButtonElement>("#post").focus();
      return;
    }
    q("#post span").textContent = "Send postcard";
    dlg.classList.add("posting");
    if (root.activeElement instanceof HTMLElement) root.activeElement.blur();
    form.inert = true;
    if (rm.matches) {
      complete();
      return;
    }
    q("#delivery").hidden = false;
    gsap
      .timeline({ onComplete: complete })
      .call(() => document.dispatchEvent(new Event("postmark")), [], 0.24)
      .fromTo(
        root.querySelectorAll<HTMLElement>("#imprint"),
        { scale: 2.1, rotation: -20, opacity: 0 },
        {
          scale: 1,
          rotation: -9,
          opacity: 0.9,
          ease: "power4.in",
          duration: 0.24,
        },
      )
      .to(paper, { scale: 0.98, y: 3, duration: 0.07 })
      .to(paper, { scale: 1, y: 0, duration: 0.12 })
      .to(
        paper,
        {
          scale: 0.15,
          y: -78,
          rotation: 6,
          opacity: 0,
          duration: 0.39,
          ease: "power3.inOut",
        },
        0.55,
      )
      .fromTo(
        root.querySelectorAll<HTMLElement>("#box"),
        { y: 115, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.41, ease: "power3.out" },
        0.78,
      )
      .fromTo(
        root.querySelectorAll<HTMLElement>("#packet"),
        { clipPath: "inset(0 0 0% 0)", opacity: 0, y: -24, rotation: 7 },
        { opacity: 1, y: 0, rotation: -5, duration: 0.23 },
        0.84,
      )
      .to(
        root.querySelectorAll<HTMLElement>("#packet"),
        { y: 48, rotation: 0, duration: 0.34, ease: "power2.inOut" },
        1.22,
      )
      .to(
        root.querySelectorAll<HTMLElement>("#packet"),
        {
          clipPath: "inset(0 0 100% 0)",
          y: 113,
          duration: 0.24,
          ease: "power2.in",
        },
        1.56,
      )
      .to(
        root.querySelectorAll<HTMLElement>("#box"),
        { y: 5, duration: 0.09 },
        1.75,
      )
      .to(root.querySelectorAll<HTMLElement>("#box"), {
        y: 0,
        duration: 0.22,
        ease: "back.out(2)",
      })
      .to(
        root.querySelectorAll<HTMLElement>("#box"),
        { opacity: 0, y: 24, duration: 0.21 },
        2.26,
      );
  };

  return {
    openForm,
    setTramReady(ready: boolean) {
      if (revealed === ready) return;
      revealed = ready;
      sync();
    },
  };
}
