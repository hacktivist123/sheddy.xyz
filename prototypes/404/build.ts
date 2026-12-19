import fs from "node:fs";
import ts from "typescript";
import os from "node:os";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = (f: string) => fs.readFileSync(f, "utf8");
const data = (f: string) =>
  "data:" +
  {
    woff2: "font/woff2",
    wav: "audio/wav",
    webp: "image/webp",
    jpg: "image/jpeg",
    svg: "image/svg+xml",
  }[f.split(".").pop() as "woff2" | "wav" | "webp" | "jpg" | "svg"] +
  ";base64," +
  fs.readFileSync("../../public/" + f).toString("base64");
const views = ["record", "escape", "map", "post", "files"];
const home =
  '<a class="home" href="https://sheddy.xyz/" target="_blank">Back home　↵</a>';
const templates = views
  .map(
    (v) =>
      "<template>" + read(v + ".html").replace("HOME", home) + "</template>",
  )
  .join("");
const menu = ["Work", "Writing", "Talks", "About", "Uses"]
  .map(
    (x) =>
      '<a target="_blank" href="https://sheddy.xyz/' +
      (x === "Writing" ? "blog" : x.toLowerCase()) +
      '">' +
      x +
      "</a>",
  )
  .join("");
const signature =
  read("../../src/components/shared/Signature.astro").split("</svg>")[0] +
  "</svg>";
const player = read("../../src/data/desk-playlist.json");
const picker = read("picker.html");
const css = read("style.css") + read("picker.css");
const script = ts.transpileModule(read("app.ts"), {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  },
}).outputText;
const gsap = read("../../node_modules/gsap/dist/gsap.min.js").split(
  "//# sourceMappingURL",
)[0];
const html =
  `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Five detours · Sheddy</title><style>${css}</style><body>
<div id="demo"><header><a href="https://sheddy.xyz/" aria-label="Home" target="_blank">${signature}</a><button id="index" aria-expanded="false">Index ＋</button><nav>${menu}</nav>
<button id="sound" aria-label="Sound effects" aria-pressed="false"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h5l5-4v14l-5-4H3Z"/><path id="silent" d="M3 3l18 18"/><path id="loud" d="M17 9q3 3 0 6m3-9q5 6 0 12"/></svg></button></header><main id="stage"></main></div>${templates}${picker}
<script>${gsap}</script><script>const playlist=${player};${script}</script></body></html>`.replace(
    /(home|topics|work)\/[\w./-]+\.(?:woff2|wav|webp|jpg|svg)/g,
    data,
  );
fs.writeFileSync(process.argv[2] || os.tmpdir() + "/five-detours.html", html);
