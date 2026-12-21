const paths = {
  left: "M21 12H3m7-7-7 7 7 7",
  right: "M3 12h18m-7-7 7 7-7 7",
  up: "M12 21V3m-7 7 7-7 7 7",
  down: "M12 3v18m-7-7 7 7 7-7",
  back: "M15 5l-7 7 7 7",
  forward: "M9 5l7 7-7 7",
  expand: "M5 9l7 7 7-7",
  counterclockwise: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  clockwise: "M21 4v6h-6m6 0a9 9 0 1 0-2 8",
  enter: "M20 5v7a2 2 0 0 1-2 2H4m5-5-5 5 5 5",
};

// Astro templates and client-rendered controls share the same fixed SVG paths.
export function arrow(name: keyof typeof paths) {
  return `<svg class="ui-arrow" aria-hidden="true" focusable="false" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-.125em;flex:none;pointer-events:none"><path d="${paths[name]}"/></svg>`;
}
