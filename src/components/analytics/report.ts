export {};

interface Article {
  page: string;
  views: number;
  halfway: number;
  finished: number;
  played: number;
  love: number;
  learn: number;
  try: number;
}

interface Report {
  environment: string;
  days: { day: string; views: number }[];
  articles: Article[];
  sources: { source: string; views: number }[];
  projects: { project: string; clicks: number }[];
}

const byId = (id: string) => document.getElementById(id)!;
const report = byId("report");
const blank = report.cloneNode(true) as HTMLElement;
const form = document.querySelector<HTMLFormElement>("#unlock")!;
const password = document.querySelector<HTMLInputElement>("#password")!;
const submit = form.querySelector("button")!;
const status = form.querySelector("p")!;
const titles: Record<string, string> = JSON.parse(report.dataset.titles!);
const count = (n: number) => n.toLocaleString("en-GB");
const date = (day: string) =>
  new Date(day).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function plot(days: Report["days"]) {
  const slider = document.querySelector<HTMLInputElement>("#day")!;
  const bars = byId("bars");
  const max = Math.max(1, ...days.map(d => d.views));
  byId("views").textContent = count(days.reduce((sum, d) => sum + d.views, 0));
  byId("period").textContent = `Last 30 days · ${date(days[0].day)} – ${date(days.at(-1)!.day)} UTC`;
  bars.replaceChildren(...days.map(d => {
    const bar = node("span");
    bar.style.height = 100 * d.views / max + "%";
    return bar;
  }));
  slider.max = String(days.length - 1);
  slider.value = slider.max;
  function select() {
    const i = slider.valueAsNumber;
    const { day, views } = days[i];
    const label = `${date(day)} · ${count(views)} ${views === 1 ? "view" : "views"}`;
    slider.setAttribute("aria-valuetext", label);
    byId("daily").textContent = label;
    bars.querySelector(".active")?.classList.remove("active");
    bars.children[i].classList.add("active");
  }
  select();
  slider.oninput = select;
  slider.onpointermove = event => {
    if (event.pointerType !== "mouse" || event.buttons) return;
    slider.valueAsNumber = Math.floor(event.offsetX / slider.clientWidth * days.length);
    select();
  };
}

function breakdown(id: string, rows: [string, number][], empty: string, total?: number) {
  const max = total ?? Math.max(...rows.map(([, value]) => value));
  if (!max || !rows.length) {
    byId(id).replaceChildren(node("p", empty));
    return;
  }
  if (!total) rows.sort((a, b) => b[1] - a[1]);
  byId(id).replaceChildren(...rows.map(([label, value]) => {
    const row = node("div");
    row.className = "metric";
    const share = 100 * value / max;
    const bar = node("span");
    bar.style.setProperty("--share", share + "%");
    const text = total ? `${count(value)} · ${Math.round(share)}%` : count(value);
    row.append(node("span", label), node("strong", text), bar);
    return row;
  }));
}

function articles(rows: Article[]) {
  const sum = (key: "views" | "halfway" | "finished" | "played") =>
    rows.reduce((n, a) => n + a[key], 0);
  breakdown("depth", [
    ["Reached halfway", sum("halfway")],
    ["Reached the end", sum("finished")],
    ["Played audio", sum("played")],
  ], "No article views yet.", sum("views"));
  const list = byId("articles");
  if (!rows.length) {
    list.replaceChildren(node("p", "No article activity yet."));
    return;
  }
  const labels = ["Views", "Reached the end", "Played audio", "Loved it", "Learned", "Tried it"];
  const header = node("div");
  header.append(node("span", "Title"), ...labels.map(label => node("span", label)));
  list.replaceChildren(header);
  for (const item of rows.sort((a, b) => b.views - a.views)) {
    const row = node("div");
    const title = node("a", titles[item.page] ?? item.page);
    if (Object.hasOwn(titles, item.page)) {
      title.href = item.page;
      title.target = "_blank";
      title.rel = "noopener noreferrer";
    }
    row.append(title);
    const values = [item.views, item.finished, item.played, item.love, item.learn, item.try];
    values.forEach((n, i) => {
      const cell = node("span");
      cell.append(node("small", labels[i]), count(n));
      row.append(cell);
    });
    list.append(row);
  }
}

function render(data: Report) {
  byId("environment").textContent = " / " + data.environment;
  plot(data.days);
  articles(data.articles);
  breakdown("sources", data.sources.map(s => [s.source, s.views]), "No traffic sources yet.");
  breakdown("projects", data.projects.map(p => [p.project, p.clicks]), "No project clicks yet.");
  form.hidden = true;
  report.hidden = byId("lock").hidden = false;
  byId("period").focus({ preventScroll: true });
}

let request: AbortController | undefined;
function lock() {
  request?.abort();
  report.hidden = byId("lock").hidden = true;
  form.hidden = false;
  password.value = "";
  status.textContent = "";
  byId("environment").textContent = "";
  report.replaceChildren(...Array.from(blank.childNodes, el => el.cloneNode(true)));
}

byId("lock").onclick = () => {
  lock();
  password.focus();
};
window.addEventListener("pagehide", lock);
form.onsubmit = async event => {
  event.preventDefault();
  if (submit.disabled) return;
  request = new AbortController();
  submit.disabled = true;
  status.textContent = "Opening report…";
  try {
    const response = await fetch("/api/activity", {
      headers: { Authorization: "Bearer " + password.value.trim() },
      cache: "no-store",
      redirect: "error",
      signal: request.signal,
    });
    if (response.status === 401) {
      status.textContent = "Incorrect password. Try again.";
      password.focus();
      return;
    }
    if (!response.ok) throw new Error();
    render(await response.json());
  } catch {
    if (!request.signal.aborted) status.textContent = "The report couldn’t load. Try again.";
  } finally {
    password.value = "";
    submit.disabled = false;
  }
};
