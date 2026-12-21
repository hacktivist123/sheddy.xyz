import { arrow } from "@/components/shared/arrow";
import { guestbook } from "./guestbook";
const paths = {
  back: "M15 5l-7 7 7 7",
  forward: "M9 5l7 7-7 7",
  side: "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM9 4v16M5 8h1M5 12h1",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  list: "M4 6h.1M4 12h.1M4 18h.1M9 6h12M9 12h12M9 18h12",
  folder: "M3 5h7l2 2h9v12H3zM3 10h18",
  desktop: "M2 4h20v14H2zM8 21h8M12 18v3",
  recent: "M12 3a9 9 0 1 1-.1 0M12 7v5l-3 2",
  search: "M10 3a7 7 0 1 1-.1 0M15 15l6 6",
  compose: "M12 4H5Q3 4 3 6v13q0 2 2 2h13q2 0 2-2v-7M10 11l9-9 3 3-9 9-4 1z",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
  check: "M3 7l2 2 4-5M12 7h9M3 17l2 2 4-5M12 17h9",
  apps: "M10 3l9 17M14 3L5 20M2 16h20",
};
const icon = (n: keyof typeof paths) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[n]}"/></svg>`;
const tool = (n: keyof typeof paths, label: string) =>
  `<button data-tool="${n}" title="${label}" aria-label="${label}">${icon(n)}</button>`;
function toolbar(body: HTMLElement, markup: string) {
  const win = body.closest<HTMLElement>(".win")!;
  win.classList.add("native");
  const head = win.querySelector<HTMLElement>(".titlebar")!;
  head.querySelector<HTMLElement>("b,.tools")?.remove();
  head.insertAdjacentHTML(
    "beforeend",
    `<div class="tools">${markup}<label class="lookup">${icon("search")}<input type="search" aria-label="Search ${win.dataset.app}" placeholder="Search"></label></div>`,
  );
  const $ = <E extends Element = HTMLElement>(s: string) =>
    win.querySelector<E>(s)!;
  const bar = $(".tools");
  bar.ondblclick = (e) => e.stopPropagation();
  return {
    win,
    $,
    search: $<HTMLInputElement>(".lookup input"),
    action: (n: string) => $<HTMLButtonElement>(`[data-tool="${n}"]`),
  };
}

export function workspaceApps({
  openApp,
  icons,
  folder,
  files,
  issue,
  tasks,
  snippets,
  esc,
}: {
  openApp: (name: string, option?: string) => void;
  icons: Record<string, string>;
  folder: string;
  files: Record<string, string>;
  issue: string;
  tasks: boolean[];
  snippets: Record<string, string[]>;
  esc: (text: string) => string;
}) {
  type Entry = [label: string, app: string, option?: string];
  const groups: Record<string, Entry[]> = {
    Desktop: ["Projects", "Talks", "Writing"].map((n) => [n, "Finder", n]),
    Projects: [
      ["pullbase-agent", "Finder", "pullbase-agent"],
      ["Test suite", "Rex"],
      ["Review plan", "T3 Code"],
    ],
    "pullbase-agent": Object.keys(files).map((n) => [n, "Zed", n]),
    Talks: [
      ["Ingress with Cilium", "Notes", "talk"],
      ["Inside the network", "Notes", "hubble"],
    ],
    Writing: [
      ["When to stop and ask", "Notes", "essay"],
      ["One job per bot", "Notes", "bot"],
    ],
    Applications: Object.keys(icons)
      .filter((n) => !["Finder", "Trash"].includes(n))
      .map((n) => [n, n]),
    Recents: [],
  };
  let grid = true;
  function finder(body: HTMLElement, tab = "Desktop") {
    const { $, search, action } = toolbar(
      body,
      `<div class="pill">${tool("back", "Back")}${tool("forward", "Forward")}</div><strong></strong><div class="pill">${tool("grid", "Icons")}${tool("list", "List")}</div>`,
    );
    const history = ["Desktop"];
    let pos = 0;
    const locations: Record<string, keyof typeof paths> = {
      Recents: "recent",
      Applications: "apps",
      Desktop: "desktop",
      Projects: "folder",
      Talks: "folder",
      Writing: "folder",
    };
    body.innerHTML = `<aside><small>Favourites</small>${Object.entries(
      locations,
    )
      .map(([n, i]) => `<button data-place="${n}">${icon(i)}${n}</button>`)
      .join(
        "",
      )}</aside><section class="browser"><div class="items"></div><div class="path"></div></section>`;
    function visit(name: string) {
      if (name !== history[pos]) {
        history.splice(++pos);
        history.push(name);
      }
      search.value = "";
      draw();
    }
    function draw() {
      const name = history[pos],
        query = search.value.trim().toLowerCase();
      const rows = query
        ? Object.entries(groups)
            .filter(([key]) => key !== "Recents")
            .flatMap(([, v]) => v)
            .filter(([n]) => n.toLowerCase().includes(query))
        : groups[name];
      $(".tools strong").textContent = query ? "Search" : name;
      action("back").disabled = !pos;
      action("forward").disabled = pos === history.length - 1;
      action("list").setAttribute("aria-pressed", String(!grid));
      action("grid").setAttribute("aria-pressed", String(grid));
      body
        .querySelectorAll<HTMLElement>("[data-place]")
        .forEach((b) =>
          b.setAttribute(
            "aria-pressed",
            String(!query && b.dataset.place === name),
          ),
        );
      const items = $(".items");
      items.className = "items " + (grid ? "icons-view" : "list-view");
      items.innerHTML =
        rows
          .map(
            ([label, app]) =>
              `<button class="item"><img alt="" draggable="false" src="${app === "Finder" ? folder : icons[app]}"><span>${esc(label)}</span><small>${app === "Finder" ? "Folder" : app}</small></button>`,
          )
          .join("") || "<p>No items</p>";
      const path =
        name === "pullbase-agent"
          ? ["Desktop", "Projects", name]
          : name === "Desktop" || query
            ? [name]
            : ["Desktop", name];
      $(".path").innerHTML =
        path.map((n) => `<button data-place="${n}">${n}</button>`).join(arrow("forward")) +
        `<span>${rows.length} item${rows.length === 1 ? "" : "s"}</span>`;
      body
        .querySelectorAll<HTMLElement>("[data-place]")
        .forEach((b) => (b.onclick = () => visit(b.dataset.place!)));
      items.querySelectorAll("button").forEach((btn, i) => {
        const row = rows[i],
          [, app, option] = row;
        const open = () => {
          if (app === "Finder" && option) return visit(option);
          groups.Recents = [
            row,
            ...groups.Recents.filter((r) => r !== row),
          ].slice(0, 10);
          openApp(app, option);
        };
        btn.onclick = (e) => {
          if (
            e.detail === 0 ||
            e.pointerType === "touch" ||
            matchMedia("(hover:none)").matches
          )
            open();
        };
        btn.ondblclick = open;
        btn.onkeydown = (e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowDown")
            (btn.nextElementSibling as HTMLElement | null)?.focus();
          if (e.key === "ArrowLeft" || e.key === "ArrowUp")
            (btn.previousElementSibling as HTMLElement | null)?.focus();
        };
      });
    }
    action("back").onclick = () => {
      pos--;
      search.value = "";
      draw();
    };
    action("forward").onclick = () => {
      pos++;
      search.value = "";
      draw();
    };
    for (const n of ["list", "grid"])
      action(n).onclick = () => {
        grid = n === "grid";
        draw();
      };
    search.oninput = draw;
    visit(tab);
  }
  type Check = { text: string; done: boolean };
  type Note = {
    id: string;
    title: string;
    text: string;
    group: string;
    draft?: boolean;
    items?: Check[];
  };
  const pinned: Note = {
    id: "guestbook",
    title: "For the next person",
    text: "Leave a note for the next visitor",
    group: "Shared",
  };
  const entries: Note[] = [
    pinned,
    {
      id: "plan",
      title: "Pullbase · review plan",
      text: issue,
      group: "Projects",
    },
    ...Object.entries(snippets).map(([id, [title, text]]) => ({
      id,
      title,
      text,
      group: ["talk", "hubble"].includes(id) ? "Talks" : "Writing",
    })),
  ];
  let selected = entries[0],
    group = "All Notes",
    serial = 0;
  const checks = [
    "Read the brief",
    "Raise the interval to 30s",
    "Run the test in Rex",
  ];
  function refreshPlan() {
    if (!planPanel?.isConnected) return;
    planPanel
      .querySelectorAll<HTMLInputElement>("[data-task]")
      .forEach((el) => (el.checked = tasks[Number(el.dataset.task)]));
  }
  let planPanel: HTMLElement | undefined;
  function notes(body: HTMLElement, id?: string) {
    if (id) {
      selected = entries.find((n) => n.id === id) || entries[0];
      group = "All Notes";
    }
    const { win, $, search, action } = toolbar(
      body,
      `${tool("side", "Show folders")}<strong></strong><div class="pill">${tool("compose", "New note")}${tool("check", "Checklist")}${tool("trash", "Delete note")}</div>`,
    );
    planPanel = body;
    body.innerHTML =
      '<aside class="folders" hidden></aside><nav class="note-list" aria-label="Notes"></nav><article class="sheet"></article>';
    function list() {
      const query = search.value.trim().toLowerCase();
      const visible = entries.filter(
        (n) =>
          (group === "All Notes" || group === n.group) &&
          (n.title + " " + n.text).toLowerCase().includes(query),
      );
      $(".tools strong").textContent = group;
      const nav = $(".note-list");
      const hasPin = visible[0] === pinned;
      nav.innerHTML =
        (hasPin ? "<small>Pinned</small>" : "") +
        visible
          .map(
            (n, i) =>
              (i === (hasPin ? 1 : 0) ? "<small>My notes</small>" : "") +
              `<button ${n === pinned ? "data-pinned" : ""} aria-pressed="${n === selected}"><strong>${esc(n.title || "New Note")}</strong><span>${esc(n.text.split("\n")[0] || "No additional text")}</span><small>${icon("folder")}${n.group}</small></button>`,
          )
          .join("") +
        (visible.length ? "" : "<p>No notes found</p>");
      nav.querySelectorAll("button").forEach(
        (b, i) =>
          (b.onclick = () => {
            selected = visible[i];
            draw();
          }),
      );
    }
    function draw() {
      const n = selected;
      win.classList.remove("choosing");
      $(".folders").hidden = true;
      list();
      const sheet = $(".sheet");
      sheet.scrollTop = 0;
      action("check").disabled = n === pinned;
      action("trash").disabled = !n.draft;
      if (n === pinned) {
        guestbook(sheet, (preview) => {
          if (selected !== pinned || !sheet.isConnected) return;
          pinned.text = preview;
          list();
        });
        return;
      }
      sheet.innerHTML = `<small>${n.group}</small><input aria-label="Note title" placeholder="New Note"><div class="checks"></div><textarea aria-label="Note body" placeholder="Start writing…"></textarea>${n.id === "plan" ? '<button class="source-link">Open sync.go</button>' : ""}`;
      const title = $<HTMLInputElement>(".sheet input"),
        area = $<HTMLTextAreaElement>(".sheet textarea");
      title.value = n.title;
      area.value = n.text;
      title.oninput = () => {
        n.title = title.value;
        list();
      };
      area.oninput = () => {
        n.text = area.value;
        list();
      };
      const tasksHere = n.id === "plan" ? checks : [];
      $(".checks").innerHTML = tasksHere
        .map(
          (label, i) =>
            `<label><input type="checkbox" data-task="${i}">${label}</label>`,
        )
        .join("");
      sheet
        .querySelectorAll<HTMLInputElement>("[data-task]")
        .forEach(
          (el) =>
            (el.onchange = () => (tasks[Number(el.dataset.task)] = el.checked)),
        );
      for (const item of n.items ?? []) addItem(item);
      refreshPlan();
      if (n.id === "plan")
        $(".source-link").onclick = () => openApp("Zed", "sync.go");
    }
    action("side").onclick = () => {
      const pane = $(".folders");
      if (win.clientWidth < 520) {
        win.classList.toggle("choosing");
        return;
      }
      pane.hidden = !pane.hidden;
      pane.innerHTML =
        "<small>On My Mac</small>" +
        ["All Notes", "Projects", "Talks", "Writing"]
          .map(
            (g) =>
              `<button aria-pressed="${g === group}">${icon("folder")}${g}</button>`,
          )
          .join("");
      pane.querySelectorAll("button").forEach(
        (b) =>
          (b.onclick = () => {
            group = b.textContent;
            search.value = "";
            selected =
              entries.find((n) => group === "All Notes" || n.group === group) ??
              entries[0];
            draw();
          }),
      );
    };
    action("compose").onclick = () => {
      selected = {
        id: "draft" + ++serial,
        title: "",
        text: "",
        group: group === "All Notes" ? "Writing" : group,
        draft: true,
      };
      entries.splice(1, 0, selected);
      search.value = "";
      draw();
      $<HTMLInputElement>(".sheet input").focus();
    };
    action("trash").onclick = () => {
      entries.splice(entries.indexOf(selected), 1);
      selected =
        entries.find((n) => group === "All Notes" || n.group === group) ??
        entries[0];
      search.value = "";
      draw();
    };
    function addItem(item: Check) {
      const line = document.createElement("div");
      line.innerHTML =
        '<input type="checkbox" aria-label="Mark complete"><input type="text" aria-label="Checklist item" placeholder="List item">';
      const [box, text] = line.querySelectorAll("input");
      box.checked = item.done;
      text.value = item.text;
      box.onchange = () => (item.done = box.checked);
      text.oninput = () => (item.text = text.value);
      text.onkeydown = (e) => {
        if (e.key === "Enter" && text.value) {
          e.preventDefault();
          action("check").click();
        }
        if ((e.key === "Backspace" || e.key === "Enter") && !text.value) {
          e.preventDefault();
          selected.items?.splice(selected.items.indexOf(item), 1);
          line.remove();
          $<HTMLTextAreaElement>(".sheet textarea").focus();
        }
      };
      $(".checks").append(line);
      return text;
    }
    action("check").onclick = () => {
      win.classList.remove("choosing");
      const item = { text: "", done: false };
      selected.items ??= [];
      selected.items.push(item);
      addItem(item).focus();
    };
    search.oninput = () => {
      win.classList.add("choosing");
      list();
    };
    draw();
  }
  return { finder, notes, refreshPlan };
}
