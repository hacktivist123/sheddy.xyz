import { gsap } from "gsap";
import { motionOK } from "@/lib/motion";

export function initShelf() {
  const root = document.querySelector<HTMLElement>(".bookmarks")!;
  const get = <E extends Element = HTMLElement>(selector: string) =>
    root.querySelector<E>(selector)!;
  const shelf = get("#folders"),
    folders = [...shelf.children] as HTMLAnchorElement[];
  const folderNames = new Map(
    folders.map((folder) => [
      folder.dataset.folder!,
      folder.dataset.title!.toLowerCase(),
    ]),
  );
  const list = get("#saved"),
    rows = [...list.children] as HTMLAnchorElement[];
  // Failed covers reveal the initial without resizing the row.
  for (const icon of list.querySelectorAll<HTMLImageElement>(".mark img")) {
    if (icon.complete && !icon.naturalWidth) icon.remove();
    else icon.addEventListener("error", () => icon.remove(), { once: true });
  }
  const field = get<HTMLInputElement>("input"),
    sort = get<HTMLSelectElement>("select"),
    more = get("#more");
  const expand = get("#expand"),
    prev = get<HTMLButtonElement>("#prev"),
    next = get<HTMLButtonElement>("#next");
  const initial = get<HTMLAnchorElement>("[aria-current]");
  let active = initial,
    limit = 5;
  const pad = (n: number) => String(n).padStart(2, "0");
  const slots = () =>
    parseInt(getComputedStyle(shelf).getPropertyValue("--slots"), 10);
  const step = () => shelf.clientWidth / slots();
  const start = () => Math.round(shelf.scrollLeft / step());
  const expanded = () => shelf.classList.contains("expanded");
  function range() {
    const first = start(),
      end = Math.min(first + slots(), folders.length);
    get("#range").textContent = pad(first + 1) + " — " + pad(end);
    prev.disabled = first === 0;
    next.disabled = end === folders.length;
  }
  function scrollToFolder(index: number, animate = true) {
    shelf.scrollTo({
      left: index * step(),
      behavior: animate && motionOK() ? "smooth" : "instant",
    });
  }
  function center(animate: boolean) {
    if (!expanded())
      scrollToFolder(
        folders.indexOf(active) - Math.floor((slots() - 1) / 2),
        animate,
      );
  }
  function toggle(value: boolean) {
    shelf.classList.toggle("expanded", value);
    expand.setAttribute("aria-expanded", String(value));
    expand.textContent = value ? "Back to shelf" : "All folders";
    get(".arrows").hidden = value;
    if (!value) center(false);
  }
  function render(animate = false, added = 0) {
    const q = field.value.trim().toLowerCase();
    const matches = rows.filter((row) =>
      q
        ? row.textContent.toLowerCase().includes(q) ||
          folderNames.get(row.dataset.owner!)?.includes(q) ||
          row.dataset.owner!.includes(q) ||
          row.href.toLowerCase().includes(q)
        : row.dataset.owner === active.dataset.folder,
    );
    matches.sort((a, b) => {
      if (sort.value === "title")
        return a
          .querySelector<HTMLElement>(".link-name")!
          .textContent.localeCompare(
            b.querySelector<HTMLElement>(".link-name")!.textContent,
          );
      return (
        (sort.value === "latest" ? -1 : 1) *
        a
          .querySelector("time")!
          .dateTime.localeCompare(b.querySelector("time")!.dateTime)
      );
    });
    const shown = matches.slice(0, limit);
    for (const row of rows) row.hidden = true;
    for (const row of shown) {
      row.hidden = false;
      list.append(row);
    }
    get("h2 span").textContent = q ? "Search" : "Saved in";
    get("h2 i").textContent = q ? "results." : active.dataset.title + ".";
    for (const folder of folders) {
      if (!q && folder === active) folder.setAttribute("aria-current", "page");
      else folder.removeAttribute("aria-current");
    }
    const empty = get(".empty");
    empty.hidden = matches.length !== 0;
    empty.textContent = q
      ? "No matches. Try a different title or website."
      : "No links in this folder yet.";
    sort.hidden = matches.length < 2;
    more.hidden = shown.length >= matches.length;
    get("#total").textContent = pad(shown.length) + " / " + pad(matches.length);
    get(".sr").textContent =
      `${matches.length} ${matches.length === 1 ? "link" : "links"} ` +
      (q ? "found" : "in " + active.dataset.title);
    if (animate && motionOK() && shown.length > added) {
      gsap.fromTo(
        shown.slice(added),
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.23,
          stagger: 0.025,
          ease: "power2.out",
          overwrite: true,
          clearProps: "opacity,transform",
        },
      );
    }
    if (added) shown[added]?.focus({ preventScroll: true });
  }
  function open(folder: HTMLAnchorElement, animate = true) {
    active = folder;
    field.value = "";
    limit = 5;
    toggle(false);
    document.title =
      (location.pathname.replace(/\/$/, "") === "/bookmarks"
        ? ""
        : folder.dataset.title + " · ") + "Bookmarks · Shedrack Akintayo";
    render(animate);
  }
  shelf.addEventListener("scroll", range, { passive: true });
  prev.onclick = () => scrollToFolder(start() - slots());
  next.onclick = () => scrollToFolder(start() + slots());
  expand.onclick = () => toggle(!expanded());
  let lastWidth = 0;
  new ResizeObserver(() => {
    if (lastWidth === shelf.clientWidth) return;
    lastWidth = shelf.clientWidth;
    center(false);
    range();
  }).observe(shelf);
  for (const folder of folders) {
    folder.onclick = (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0)
        return;
      e.preventDefault();
      const wasExpanded = expanded();
      if (location.pathname !== folder.pathname)
        history.pushState(null, "", folder.href);
      open(folder);
      if (wasExpanded)
        shelf.scrollIntoView({ block: "nearest", behavior: "instant" });
    };
  }
  shelf.addEventListener("keydown", (e) => {
    if (!(e.target instanceof HTMLAnchorElement)) return;
    const i = folders.indexOf(e.target);
    const to: Record<string, number> = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      Home: 0,
      End: folders.length - 1,
    };
    if (expanded()) {
      to.ArrowDown = i + slots();
      to.ArrowUp = i - slots();
    }
    if (e.key in to) {
      e.preventDefault();
      folders[to[e.key]]?.focus();
    }
  });
  window.addEventListener("popstate", () => {
    open(
      folders.find(
        (f) => f.pathname === location.pathname.replace(/\/$/, ""),
      ) || initial,
      false,
    );
    active.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      document.querySelector<HTMLElement>("dialog[open]") ||
      !(e.target instanceof Element) ||
      e.target.closest("textarea,[contenteditable]")
    )
      return;
    if (e.key === "/" && !e.target.matches("input,select")) {
      e.preventDefault();
      field.focus();
    }
    if (e.key === "Escape" && (field === e.target || expanded())) {
      e.preventDefault();
      field.value = "";
      toggle(false);
      render();
      active.focus();
    }
  });
  field.oninput = () => {
    limit = 5;
    render();
  };
  sort.onchange = () => {
    limit = 5;
    render(true);
  };
  more.onclick = () => {
    const previous = limit;
    limit += 5;
    render(true, previous);
  };
  render();
  center(false);
  range();
}
