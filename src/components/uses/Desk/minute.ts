// The desk and simulated Mac are mutually exclusive. Only the visible one ticks.
export function onVisibleMinute(
  element: HTMLElement,
  update: (now: Date) => void,
) {
  let visible = false;
  let timer: number | undefined;

  function sync() {
    window.clearTimeout(timer);
    if (!visible || document.hidden || !element.isConnected) return;

    const now = new Date();
    update(now);
    timer = window.setTimeout(sync, 60_000 - (now.getTime() % 60_000));
  }

  const observer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  });
  observer.observe(element);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pageshow", sync);
}
