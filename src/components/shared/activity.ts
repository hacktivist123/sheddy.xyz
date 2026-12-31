function recordPage() {
  if (navigator.doNotTrack === "1" || ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl)) return;
  if (!crypto.randomUUID || /bot|crawler|spider|lighthouse/i.test(navigator.userAgent)) return;
  if (/^\/design-system\/?$/.test(location.pathname)) return;
  const id = crypto.randomUUID();
  const path = location.pathname.replace(/\/$/, "") || "/";
  const page = path.startsWith("/blog/") ? path : "/" + path.split("/")[1];
  function send(kind: string, value = "") {
    void fetch("/api/activity", {
      method: "POST", keepalive: true, referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, page, kind, value }),
    }).catch(() => {});
  }

  const source = document.referrer ? new URL(document.referrer).hostname : "Direct";
  send("view", source === location.hostname ? "" : source);
  if (page === "/" || page === "/work") {
    function project(event: MouseEvent) {
      if (event.defaultPrevented || event.button > 1 || !(event.target instanceof Element)) return;
      const name = event.target.closest<HTMLAnchorElement>("a[data-project-name]")?.dataset.projectName;
      if (name) send("project", name);
    }
    document.addEventListener("click", project);
    document.addEventListener("auxclick", project);
  }

  const prose = document.querySelector<HTMLElement>("article .prose");
  if (!prose) return;
  document.addEventListener("article:playing", () => send("play"), { once: true });
  // Observe points in the article body without a scroll listener or layout reads.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      send(entry.target.getAttribute("data-depth")!);
      observer.unobserve(entry.target);
      entry.target.remove();
    }
  });
  for (const [kind, top] of [["half", "50%"], ["finish", "95%"]]) {
    const target = document.createElement("span");
    target.setAttribute("aria-hidden", "true");
    target.dataset.depth = kind;
    target.style.cssText = "position:absolute;pointer-events:none;left:0;width:1px;bottom:0;top:" + top;
    prose.append(target);
    observer.observe(target);
  }
}

if (document.visibilityState === "visible") recordPage();
else document.addEventListener("visibilitychange", recordPage, { once: true });
