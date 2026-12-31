import { workspaceApps } from "./workspace-apps";
import { gsap } from "gsap";
export function mountDesktop(host: HTMLElement, openScene: () => void) {
  const root = host.shadowRoot!;
  const stage = root.querySelector<HTMLElement>(".world")!;
  const icons = Object.fromEntries(
    [
      "Finder",
      "Zed",
      "Rex",
      "Amp",
      "T3 Code",
      "Notes",
      "Calculator",
      "Trash",
    ].map((name) => [
      name,
      "/uses/" + (name === "T3 Code" ? "T3" : name) + ".png",
    ]),
  );
  const folder = "/uses/Folder.png";
  const names = Object.keys(icons);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const $ = <E extends Element = HTMLElement>(
    s: string,
    el: ParentNode = root,
  ) => el.querySelector<E>(s)!;
  const $$ = <E extends Element = HTMLElement>(
    s: string,
    el: ParentNode = root,
  ) => [...el.querySelectorAll<E>(s)];
  const esc = (s: string) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const local = { timeZone: "Europe/London" };
  const clock = () =>
    new Date().toLocaleTimeString("en-GB", {
      ...local,
      hour: "2-digit",
      minute: "2-digit",
    });
  const original =
    'package agent\n\nimport "time"\n\n// Delay before the next sync.\nconst interval = 5 * time.Second\n';
  const files: Record<string, string> = {
    "sync.go": original,
    "sync_test.go":
      'package agent\n\nimport (\n  "testing"\n  "time"\n)\n\nfunc TestInterval(t *testing.T) {\n  if interval < 30 * time.Second {\n    t.Fatal("Syncing too often")\n  }\n}',
    "README.md":
      "# pullbase-agent\n\nDemo project · GitOps\n\nThe agent checks Git every 5 seconds. We want a minimum of 30 seconds between checks.\n\nChange the interval in sync.go. Run go test ./... in Rex to check your change.",
  };
  let log =
      "sheddy@air  ~/Developer/pullbase-agent   git:main\n\nTry go test ./... or type help.\n",
    selected = "sync.go",
    tasks = [true, false, false],
    z = 5,
    verified = "";
  const issue =
    "The agent checks Git every 5 seconds. We need at least 30 seconds between checks.";
  const glyph =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17 1q0 5-5 5 0-4 5-5M12 7c-2 0-6-3-9 2s2 14 5 14c2 0 2-2 6-1s4 0 7-5q-6-3-1-9c-3-3-6-1-8-1"/></svg>';
  const os = $(".desktop"),
    still = $(".still");
  const home = $(".return"),
    menuIcons = {
      battery:
        '<rect x="1" y="5" width="19" height="11" rx="3"/><rect x="3" y="7" width="14" height="7" rx="1" fill="currentColor" stroke="none"/><path d="M22 9v3"/>',
      wifi: '<path d="M2 8q10-9 20 0M5 11q7-6 14 0M8 14q4-3 8 0M11 17h2" stroke-width="2.6"/>',
      search:
        '<circle cx="10" cy="9" r="6.5"/><path d="m15 14 6 6" stroke-width="2"/>',
      control:
        '<rect x="3" y="3" width="18" height="6" rx="3"/><rect x="3" y="13" width="18" height="6" rx="3"/><circle cx="7" cy="6" r="1.5" fill="currentColor"/><circle cx="17" cy="16" r="1.5" fill="currentColor"/>',
    };
  function symbol(name: keyof typeof menuIcons) {
    return (
      '<svg viewBox="0 0 24 22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" aria-hidden="true">' +
      menuIcons[name] +
      "</svg>"
    );
  }
  function tick() {
    const now = new Date();
    $$(".tick").forEach((el) => (el.textContent = clock()));
    $(".today").textContent = now.toLocaleDateString("en-GB", {
      ...local,
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    if ($(".date"))
      $(".date").textContent = now.toLocaleDateString("en-GB", {
        ...local,
        weekday: "short",
        day: "numeric",
        month: "short",
      });
  }
  tick();
  const timer = setInterval(() => {
    if (!host.isConnected) clearInterval(timer);
    else if (!document.hidden) tick();
  }, 15000);
  const folders = ["Projects", "Talks", "Writing"];
  function desktop() {
    os.innerHTML = `<div class="bar">
 <button aria-label="Apple menu" data-menu="Mac">${glyph}</button>
 <button id="front" data-menu="App">Finder</button>
 <div class="menus">${["File", "Edit", "View", "Go", "Window", "Help"].map((n) => `<button data-menu="${n}">${n}</button>`).join("")}</div>
 <div class="status">${symbol("battery")}${symbol("wifi")}<button aria-label="Spotlight">${symbol("search")}</button><button data-menu="Control" aria-label="Control Centre">${symbol("control")}</button><time><span class="date"></span>　<span class="tick"></span></time></div></div>
 <button class="desk-file"><img alt="" width="60" height="40" src="/uses/desk.webp"/>My desk.glb</button>
 <div class="files">${folders.map((n) => `<button data-folder="${n}"><img alt="" draggable="false" src="${folder}"><span>${n}</span></button>`).join("")}</div>
 <div class="dock" role="group" aria-label="Apps">${names.map((n) => `<button aria-label="${n}"><img alt="" draggable="false" src="${icons[n]}"></button>`).join("")}</div>
 <div class="popup" hidden></div>`;
    tick();
    const popup = $(".popup");
    function dismiss() {
      popup.hidden = true;
      popup.replaceChildren();
      $$("[data-menu]").forEach((b) => b.removeAttribute("aria-expanded"));
    }
    type MenuAction = [string, () => void];
    function actions(list: MenuAction[], anchor: HTMLElement) {
      dismiss();
      popup.hidden = false;
      popup.className = "popup";
      anchor.setAttribute("aria-expanded", "true");
      for (const [title, fn] of list) {
        const b = document.createElement("button");
        b.textContent = title;
        b.onclick = () => {
          dismiss();
          fn();
        };
        popup.append(b);
      }
      popup.style.left =
        Math.max(
          4,
          Math.min(
            anchor.getBoundingClientRect().left -
              os.getBoundingClientRect().left,
            os.clientWidth - popup.offsetWidth - 5,
          ),
        ) + "px";
      popup.querySelector("button")?.focus({ preventScroll: true });
    }
    const go = folders.map<MenuAction>((f) => [f, () => openApp("Finder", f)]);
    const apps = names.map<MenuAction>((n) => [n, () => openApp(n)]);
    function spotlight() {
      dismiss();
      popup.hidden = false;
      popup.className = "popup spotlight";
      popup.innerHTML =
        '<input type="search" placeholder="Spotlight Search" aria-label="Search demo apps and folders"><div></div>';
      const input = $<HTMLInputElement>("input", popup),
        hits = $("div", popup);
      const search = () => {
        hits.replaceChildren();
        for (const [n, fn] of [...apps, ...go]
          .filter(([n]) => n.toLowerCase().includes(input.value.toLowerCase()))
          .slice(0, 5)) {
          const b = document.createElement("button");
          b.innerHTML = '<img src="' + (icons[n] || folder) + '" alt="">' + n;
          b.onclick = () => {
            dismiss();
            fn();
          };
          hits.append(b);
        }
        if (!hits.childElementCount) hits.textContent = "No results";
      };
      input.onkeydown = (e) => {
        if (e.key === "Enter") hits.querySelector("button")?.click();
      };
      input.oninput = search;
      search();
      input.focus({ preventScroll: true });
    }
    $('[aria-label="Spotlight"]').onclick = spotlight;
    function showDesktop() {
      $$(".win").forEach((w) => (w.hidden = true));
      $("#front").textContent = "Finder";
    }
    const about = () => openApp("About This Mac");
    for (const b of $$("[data-menu]")) {
      b.onclick = () => {
        if (b.hasAttribute("aria-expanded")) return dismiss();
        const top = $$(".win:not([hidden])").sort(
          (a, b) => Number(b.style.zIndex) - Number(a.style.zIndex),
        )[0];
        const control = (label: string) => () =>
          $('.lights [aria-label="' + label + '"]', top).click();
        const items: Record<string, MenuAction[]> = {
          Mac: [
            ["About This Mac", about],
            ["Return to desk", leave],
          ],
          App: [
            [
              "Show " + $("#front").textContent,
              () => openApp($("#front").textContent),
            ],
            ...(top
              ? [["Close Window", control("Close")] satisfies MenuAction]
              : []),
          ],
          File: [
            ["Open Project", () => openApp("Finder")],
            ["Open Notes", () => openApp("Notes")],
          ],
          Edit: [
            ["Edit sync.go", () => openApp("Zed", "sync.go")],
            ["Find…", spotlight],
          ],
          View: [
            ["Show Desktop", showDesktop],
            ...(top ? [["Zoom", control("Zoom")] satisfies MenuAction] : []),
          ],
          Go: go,
          Window: [
            ...(top
              ? [["Minimise", control("Minimise")] satisfies MenuAction]
              : []),
            ...$$(".win").map<MenuAction>((w) => [
              w.dataset.app!,
              () => openApp(w.dataset.app!),
            ]),
            ["Show Desktop", showDesktop],
          ],
          Help: [
            ["Review the plan", () => openApp("Notes", "plan")],
            ["Search apps", spotlight],
          ],
          Control: [
            ["Show Desktop", showDesktop],
            ["Spotlight", spotlight],
            ["Back to desk", leave],
          ],
        };
        actions(items[b.dataset.menu!], b);
      };
    }
    os.onpointerdown = (e) => {
      if (
        e.target instanceof Element &&
        !e.target.closest(".popup,[data-menu]")
      )
        dismiss();
    };
    os.onkeydown = (e) => {
      if (e.key === "Escape" && !popup.hidden) {
        e.stopPropagation();
        dismiss();
        $("#front").focus({ preventScroll: true });
      }
      if (
        e.key === "/" &&
        e.target instanceof Element &&
        !e.target.matches("textarea,input") &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        spotlight();
      }
    };
    $$<HTMLButtonElement>(".files button").forEach(
      (b) => (b.onclick = () => openApp("Finder", b.dataset.folder)),
    );
    $(".desk-file").onclick = openScene;
    const dock = $(".dock");
    const buttons = $$("button", dock);
    buttons.forEach((btn, i) => {
      btn.onclick = () => openApp(names[i]);
      btn.onpointerenter = (e) => {
        if (e.pointerType === "mouse") magnify(i);
      };
      btn.onfocus = () => magnify(i);
    });
    function magnify(i: number) {
      if (reduce.matches || stage.clientWidth < 600) return;
      buttons.forEach((b, k) => {
        const scale = [1.3, 1.12, 1.03][Math.abs(i - k)] || 1;
        gsap.to($("img", b), {
          scale,
          y: -(scale - 1) * 30,
          duration: 0.18,
          overwrite: true,
          ease: "power2.out",
        });
      });
    }
    dock.onpointerleave = () => magnify(-5);
    dock.addEventListener("focusout", () => magnify(-5));
  }
  const mac = $(".mac");
  function launch(name?: string, option?: string) {
    if (!os.childElementCount) desktop();
    if (os.hidden) {
      gsap.killTweensOf(still);
      gsap.set(still, { clearProps: "transform" });
      const screen = $("#wallpaper").getBoundingClientRect(),
        area = stage.getBoundingClientRect();
      const scale = Math.max(
        area.width / screen.width,
        area.height / screen.height,
      );
      const x =
        (area.left + area.width / 2 - screen.left - screen.width / 2) * scale;
      const y =
        (area.top + area.height / 2 - screen.top - screen.height / 2) * scale;
      os.hidden = false;
      still.inert = true;
      if (!reduce.matches) {
        gsap.to(still, { scale, x, y, duration: 0.72, ease: "power3.inOut" });
        gsap.fromTo(
          os,
          { opacity: 0, scale: 0.96 },
          {
            opacity: 1,
            scale: 1,
            delay: 0.33,
            duration: 0.36,
            ease: "power2.out",
            clearProps: "transform,opacity",
          },
        );
      }
      home.hidden = false;
      if (!name) os.focus({ preventScroll: true });
    }
    if (name) openApp(name, option);
  }
  function leave() {
    gsap.killTweensOf([os, still]);
    gsap.set(os, { clearProps: "transform,opacity" });
    os.hidden = true;
    still.inert = false;
    gsap.to(still, {
      scale: 1,
      x: 0,
      y: 0,
      clearProps: "transform",
      duration: reduce.matches ? 0 : 0.48,
      ease: "power3.out",
    });
    home.hidden = true;
    mac.focus({ preventScroll: true });
  }
  mac.onclick = () => {
    if (!still.hidden) launch();
  };
  home.onclick = leave;
  root.addEventListener("keydown", (e) => {
    if (
      e instanceof KeyboardEvent &&
      e.key === "Escape" &&
      !os.hidden &&
      e.target instanceof Element &&
      !e.target.matches("input,textarea")
    )
      leave();
  });
  function front(w: HTMLElement) {
    w.style.zIndex = String(++z);
    $("#front").textContent = w.dataset.app!;
    $$(".win").forEach((other) =>
      other.classList.toggle("inactive", other !== w),
    );
  }
  function openApp(name: string, option?: string) {
    const icon = $('.dock [aria-label="' + name + '"]');
    let w = $('.win[data-app="' + name + '"]');
    if (!w) {
      w = document.createElement("section");
      w.dataset.app = name;
      w.setAttribute("aria-label", name);
      w.className =
        "win" + (["Rex", "Zed", "Amp"].includes(name) ? " dark" : "");
      w.innerHTML =
        '<div class="titlebar"><div class="lights"><button aria-label="Close">×</button><button aria-label="Minimise">−</button><button aria-label="Zoom">+</button></div><b>' +
        name +
        (["Zed", "Rex", "Amp", "T3 Code"].includes(name)
          ? " — pullbase-agent"
          : "") +
        '</b></div><div class="content"></div>';
      const offset = $$(".win").length % 4;
      w.style.left = 7 + offset * 4 + "%";
      w.style.top = 49 + offset * 7 + "px";
      $(".desktop").append(w);
      icon?.classList.add("running");
      w.onpointerdown = () => front(w);
      w.addEventListener("focusin", () => front(w));
      const title = $(".titlebar", w);
      let drag: [number, number, number, number] | null;
      title.onpointerdown = (e) => {
        if (
          !(e.target instanceof Element) ||
          e.target.closest("button,input") ||
          w.classList.contains("full") ||
          $(".world").clientWidth <= 600
        )
          return;
        drag = [e.clientX, e.clientY, w.offsetLeft, w.offsetTop];
        title.setPointerCapture(e.pointerId);
      };
      title.onpointermove = (e) => {
        if (!drag) return;
        w.style.left =
          gsap.utils.clamp(
            0,
            w.parentElement!.clientWidth - w.clientWidth,
            drag[2] + e.clientX - drag[0],
          ) + "px";
        w.style.top =
          gsap.utils.clamp(
            31,
            w.parentElement!.clientHeight - w.clientHeight - 75,
            drag[3] + e.clientY - drag[1],
          ) + "px";
      };
      title.onpointerup = title.onpointercancel = () => (drag = null);
      const [close, min, zoom] = $$("button", title);
      close.onclick = min.onclick = (event) => {
        if (w.hidden) return;
        if (event.currentTarget === close) {
          w.remove();
          icon?.classList.remove("running");
        } else w.hidden = true;
        const top = $$(".win:not([hidden])").sort(
          (a, b) => Number(b.style.zIndex) - Number(a.style.zIndex),
        )[0];
        if (top) front(top);
        else $("#front").textContent = "Finder";
        icon?.focus({ preventScroll: true });
      };
      zoom.onclick = () => w.classList.toggle("full");
      title.ondblclick = (e) => {
        if (e.target instanceof Element && !e.target.closest("button,input"))
          zoom.click();
      };
      if (name === "Calculator") w.classList.add("calculator");
      if (!reduce.matches && stage.clientWidth > 600)
        gsap.from(w, {
          scale: 0.88,
          y: 30,
          opacity: 0,
          duration: 0.25,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
    }
    const existing = w.hidden || $(".content", w).childElementCount;
    w.hidden = false;
    front(w);
    const body = $(".content", w);
    const apps: Record<
      string,
      (body: HTMLElement, option: string | undefined, name: string) => void
    > = {
      Calculator: calculator,
      Trash: trash,
      "About This Mac": about,
      Finder: finder,
      Zed: editor,
      Rex: terminal,
      Notes: notes,
      Amp: agent,
      "T3 Code": agent,
    };
    if (
      !existing ||
      option !== undefined ||
      ["Rex", "Amp", "T3 Code"].includes(name)
    )
      apps[name](body, option, name);
  }
  function split(
    body: HTMLElement,
    tabs: string[],
    active: string,
    choose: (key: string) => void,
    label: string,
  ) {
    body.innerHTML =
      '<div class="split"><div class="side"><small>' +
      label +
      "</small>" +
      tabs
        .map(
          (t) =>
            '<button aria-pressed="' +
            (active === t) +
            '">' +
            esc(t) +
            "</button>",
        )
        .join("") +
      '</div><div class="page"></div></div>';
    $$(".side button", body).forEach(
      (b) => (b.onclick = () => choose(b.textContent)),
    );
    return $(".page", body);
  }
  function editor(body: HTMLElement, file = selected) {
    selected = file;
    const page = split(
      body,
      Object.keys(files),
      file,
      (k) => editor(body, k),
      "pullbase-agent",
    );
    page.classList.add("editor");
    page.innerHTML =
      '<div class="line"><span>' +
      file +
      '</span><span>main</span></div><textarea aria-label="' +
      file +
      '" class="code" spellcheck="false" autocapitalize="off"></textarea><div class="line"><span>' +
      (file === "sync.go" ? "Change 5 to 30" : "Read only") +
      '</span><button class="primary">Run tests</button></div>';
    const input = $<HTMLTextAreaElement>("textarea", page);
    const layer = document.createElement("div");
    layer.className = "source";
    input.before(layer);
    const mirror = document.createElement("pre");
    mirror.setAttribute("aria-hidden", "true");
    layer.append(mirror, input);
    function paint() {
      mirror.innerHTML =
        esc(input.value).replace(
          /(\/\/[^\n]*|&quot;.*?&quot;|\b(?:package|import|func|const|if)\b|\b\d+\b)/g,
          (t) =>
            '<span class="' +
            (t.startsWith("/")
              ? "comment"
              : t.startsWith("&")
                ? "str"
                : /^\d/.test(t)
                  ? "num"
                  : "kw") +
            '">' +
            t +
            "</span>",
        ) + "\n";
      mirror.scrollTop = input.scrollTop;
    }
    input.onscroll = () => (mirror.scrollTop = input.scrollTop);
    input.value = files[file];
    paint();
    input.readOnly = file !== "sync.go";
    input.oninput = () => {
      paint();
      files[file] = input.value;
      verified = "";
      tasks[1] = passes();
      tasks[2] = false;
      refreshPlan();
    };
    $(".primary", page).onclick = () => {
      command("go test ./...");
      openApp("Rex");
    };
  }
  function passes() {
    return (
      Number(
        /^const interval\s*=\s*(\d+)\s*\*\s*time.Second\s*$/m.exec(
          files["sync.go"],
        )?.[1],
      ) >= 30
    );
  }
  function command(value: string) {
    const input = value.trim();
    if (!input) return;
    if (input === "clear") {
      log = "";
      return;
    }
    const cmds: Record<string, string> = {
      help: "ls   pwd   cat sync.go   go test ./...   git status   clear\nopen zed   open notes   open amp   open t3",
      ls: Object.keys(files).join("    "),
      pwd: "/Users/sheddy/Developer/pullbase-agent",
      "git status":
        files["sync.go"] === original
          ? "On branch main · clean"
          : "On branch main\n  modified: sync.go",
      "cat sync.go": files["sync.go"],
    };
    let result = Object.hasOwn(cmds, input)
      ? cmds[input]
      : "Demo shell · type help for commands";
    if (["go test", "go test ./..."].includes(input)) {
      verified = files["sync.go"];
      tasks[2] = passes();
      result = passes()
        ? "PASS   TestInterval\nok     pullbase-agent    0.018s"
        : "FAIL   TestInterval\nExpected at least 30 * time.Second in sync.go\nOpen Zed to edit the interval.";
      refreshPlan();
    }
    log += "\n❯ " + input + "\n" + result + "\n";
    const next: Record<string, string> = {
      "open zed": "Zed",
      "open amp": "Amp",
      "open notes": "Notes",
      "open t3": "T3 Code",
    };
    if (Object.hasOwn(next, input)) {
      log = log.slice(0, -result.length - 1) + "\n";
      openApp(next[input]);
    }
  }
  function terminal(body: HTMLElement) {
    body.innerHTML =
      '<div class="terminal"><pre></pre><form><b>❯</b><input aria-label="Demo command" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="help"></form><div class="choices"><button class="chip">go test ./...</button><button class="chip">git status</button><button class="chip">open zed</button></div></div>';
    const run = (v: string) => {
      command(v);
      $("pre", body).textContent = log;
      $<HTMLInputElement>("input", body).value = "";
      $(".terminal", body).scrollTop = 99999;
    };
    $("form", body).onsubmit = (e) => {
      e.preventDefault();
      run($<HTMLInputElement>("input", body).value);
    };
    $$(".chip", body).forEach((b) => (b.onclick = () => run(b.textContent)));
    run("");
    if (matchMedia("(pointer:fine)").matches)
      $<HTMLInputElement>("input", body).focus({ preventScroll: true });
  }
  function agent(body: HTMLElement, _option: string | undefined, name: string) {
    const amp = name === "Amp";
    body.innerHTML =
      '<div class="page agent"><div class="sub">' +
      (amp ? "Amp　/　Code review" : "T3 Code　/　Plan · Astra") +
      '</div><p class="request">' +
      (amp
        ? "Review the sync interval in this branch."
        : "How would you cut down on polling without changing the sync logic?") +
      "</p><b>" +
      name +
      "</b><p>" +
      (passes()
        ? "The interval meets the 30-second minimum. " +
          (verified === files["sync.go"]
            ? "The check passed."
            : "Run the check before merging.")
        : amp
          ? "The current interval is too short. Here’s a proposed change to the demo file."
          : "Read sync.go, raise the interval to 30 seconds, then run TestInterval. This reduces checks from 12 to 2 per minute.") +
      '</p><pre class="diff"></pre><div class="choices"></div></div>';
    $(".diff", body).textContent = passes()
      ? files["sync.go"].split("\n").find((l) => l.includes("const interval"))!
      : "− " +
        (files["sync.go"]
          .split("\n")
          .find((l) => l.includes("const interval")) || "missing interval") +
        "\n+ const interval = 30 * time.Second";
    const actions = passes()
      ? ["Run tests", "Open Zed"]
      : amp
        ? ["Apply demo fix", "Open Zed"]
        : ["Review in Amp", "Open Zed"];
    actions.forEach((a, i) => {
      const btn = document.createElement("button");
      btn.className = i ? "chip" : "primary";
      btn.textContent = a;
      btn.onclick = () => {
        if (a === "Open Zed") return openApp("Zed", "sync.go");
        if (a === "Review in Amp") return openApp("Amp");
        if (a === "Run tests") {
          command("go test ./...");
          return openApp("Rex");
        }
        const code = files["sync.go"],
          line = /^const interval.*$/m;
        files["sync.go"] = line.test(code)
          ? code.replace(line, "const interval = 30 * time.Second")
          : code + "\nconst interval = 30 * time.Second\n";
        tasks[1] = true;
        tasks[2] = false;
        verified = "";
        const existing = $(".win[data-app=Zed] .content");
        if (existing) editor(existing, "sync.go");
        refreshPlan();
        agent(body, undefined, name);
      };
      $(".choices", body).append(btn);
    });
  }
  const snippets = {
    talk: [
      "Ingress with Cilium",
      "Open with the question. What if the CNI could handle ingress too? Then show the request path.",
    ],
    hubble: [
      "Inside the network",
      "Follow one dropped packet through the cluster. What can Hubble tell us about it?",
    ],
    essay: [
      "When to stop and ask",
      "The agent knew how to act, but it did not know what the developer wanted.",
    ],
    bot: [
      "One job per bot",
      "When work comes in, it goes to the owner, not to the whole team.",
    ],
  };
  const { finder, notes, refreshPlan } = workspaceApps({
    openApp,
    icons,
    folder,
    files,
    issue,
    tasks,
    snippets,
    esc,
  });
  function calculator(body: HTMLElement) {
    body.innerHTML =
      '<div class="calc"><output>0</output><div>' +
      [
        "AC",
        "±",
        "%",
        "÷",
        7,
        8,
        9,
        "×",
        4,
        5,
        6,
        "−",
        1,
        2,
        3,
        "+",
        0,
        ".",
        "=",
      ]
        .map((k) => "<button>" + k + "</button>")
        .join("") +
      "</div></div>";
    const output = $<HTMLOutputElement>("output", body);
    let prev = 0,
      operation = "",
      fresh = true;
    function calculate(n: number) {
      const value =
        { "+": prev + n, "−": prev - n, "×": prev * n, "÷": prev / n }[
          operation
        ] ?? n;
      return Number.isFinite(value) ? String(+value.toPrecision(10)) : "Error";
    }
    $$("button", body).forEach(
      (btn) =>
        (btn.onclick = () => {
          const key = btn.textContent;
          let value = output.value === "Error" ? "0" : output.value;
          if (/[0-9.]/.test(key)) {
            if (fresh) value = "0";
            if (key === "." && value.includes(".")) return;
            if (value.length < 12)
              output.value = value === "0" && key !== "." ? key : value + key;
            fresh = false;
            return;
          }
          if (key === "AC") {
            output.value = "0";
            operation = "";
            fresh = true;
            return;
          }
          if (key === "±" || key === "%") {
            output.value = String(+value * (key === "±" ? -1 : 0.01));
            return;
          }
          if (!fresh) output.value = calculate(+value);
          prev = Number(output.value);
          operation = key === "=" ? "" : key;
          fresh = true;
        }),
    );
  }
  function about(body: HTMLElement) {
    body.innerHTML =
      '<div class="about"><div></div><h2>MacBook Air</h2><p>Midnight · Apple M5</p><small>Sheddy’s simulated desktop</small></div>';
  }
  function trash(body: HTMLElement) {
    body.innerHTML =
      '<div class="about"><img width="84" alt="" src="' +
      icons.Trash +
      '"><h2>Trash is empty</h2></div>';
  }
  return launch;
}
