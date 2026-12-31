import * as T from "three";
import {
  finish,
  mesh,
  slab,
  texture,
  surface,
  lathe,
  disc,
  mug,
} from "./model-parts";
import { station, capsule } from "./vertuo";
import { headphones } from "./headphones";

const ink = 0x12141a,
  silver = 0xb7bbc1,
  night = 0x132236;
function paper() {
  const g = new T.Group();
  slab(g, 18.7, 0.47, 24.6, 0.22, finish(silver, 0.8));
  slab(g, 17.5, 0.06, 24.38, 0.03, 0xdcdad5, 0.53, 0.23);
  slab(g, 1.11, 0.48, 24.45, 0.2, finish(0x626366, 0.7), -8.76, 0);
  const page = texture(768, 1024, (c, w, h) => {
    c.fillStyle = "#deddd7";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#bbb9b3";
    c.lineWidth = 3;
    c.strokeRect(0, 0, w, h);
    c.fillStyle = "#242529";
    c.textAlign = "center";
    c.font = "bold 55px Georgia";
    c.fillText("reMarkable", 384, 516);
  });
  surface(g, 15.8, 21.1, page, 0.55, 0.27, -0.77);
  slab(g, 0.87, 0.87, 15.4, 0.42, 0x252529, 9.8, 0.22, -1.1);
  mesh(g, new T.ConeGeometry(0.432, 1.65, 32), ink, 9.8, 0.22, 7.4).rotation.x =
    Math.PI / 2;
  for (const x of [-8.7, 8.7])
    for (const z of [-11.6, 11.6])
      mesh(g, new T.CylinderGeometry(0.32, 0.32, 0.08), 0xb2b2ac, x, -0.25, z);
  return g;
}
function speaker() {
  const g = new T.Group();
  const weave = texture(256, 256, (c) => {
    c.fillStyle = "#081628";
    c.fillRect(0, 0, 256, 256);
    for (let i = -1; i < 10; i++)
      for (let j = -1; j < 10; j++) {
        let x = 32 * i + (j % 2) * 16,
          y = j * 32;
        const grad = c.createRadialGradient(x - 4, y - 7, 1, x, y, 20);
        grad.addColorStop(0, "#799ab3");
        grad.addColorStop(0.52, "#325377");
        grad.addColorStop(1, "#183a5b");
        c.fillStyle = grad;
        c.beginPath();
        c.ellipse(x, y, 13, 18, (i + j) % 2 ? 0.3 : -0.3, 0, 7);
        c.fill();
      }
  });
  weave.wrapS = weave.wrapT = T.RepeatWrapping;
  weave.repeat.set(20, 9);
  const fabric = finish(0xffffff, 0, 0.96, weave);
  fabric.bumpMap = weave;
  fabric.bumpScale = 0.08;
  lathe(
    g,
    [
      [0, -4.18],
      [2.35, -4.18],
      [3.09, -3.9],
      [4.36, -2.32],
      [4.86, -0.5],
      [4.78, 1],
      [4.21, 2.42],
      [3.18, 3.68],
      [2.85, 3.86],
      [2.46, 3.81],
      [2.3, 3.67],
    ],
    fabric,
  );
  disc(g, 2.44, 3.76, finish(0x527798, 0.15, 0.2));
  disc(g, 2.65, -4.17, 0x314864);
  const cord = new T.CatmullRomCurve3(
    [
      [0, -3.2, -3.2],
      [0, -3.6, -4.15],
      [0, -3.9, -4.85],
      [0, -3.95, -5.7],
    ].map((a) => new T.Vector3(...a)),
  );
  mesh(g, new T.TubeGeometry(cord, 12, 0.17, 10), 0x456286, 0, 0, 0);
  const top = texture(512, 512, (c) => {
    c.fillStyle = "#849ebb";
    c.fillRect(0, 0, 512, 512);
    c.globalCompositeOperation = "lighter";
    for (const [x, y, col, r] of [
      [298, 270, "#035e9f", 190],
      [209, 212, "#614887", 163],
      [262, 221, "#169eac", 106],
      [173, 278, "#8b2251", 90],
    ] as const) {
      const grad = c.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, col);
      grad.addColorStop(1, "transparent");
      c.fillStyle = grad;
      c.fillRect(0, 0, 512, 512);
    }
    c.fillStyle = "#fff";
    c.font = "38px Arial";
    c.fillText("−", 52, 269);
    c.fillText("+", 436, 269);
  });
  const touch = mesh(
    g,
    new T.CircleGeometry(2.38, 96),
    new T.MeshBasicMaterial({ map: top }),
    0,
    3.79,
    0,
  );
  touch.rotation.x = -Math.PI / 2;
  touch.name = "touch";
  return g;
}
function trackpad() {
  const g = new T.Group();
  const base = slab(g, 16, 0.78, 11.5, 0.36, finish(silver, 0.75));
  for (const x of [-6.95, 6.95])
    for (const z of [-4.7, 4.7])
      mesh(
        g,
        new T.CylinderGeometry(0.45, 0.46, 0.12, 32),
        0x858487,
        x,
        -0.4,
        z,
      );
  const face = base.geometry.attributes.position;
  for (let i = 0; i < face.count; i++)
    if (face.getY(i) < 0) face.setY(i, face.getY(i) + 0.045 * face.getZ(i));
  base.geometry.computeVertexNormals();
  slab(g, 15.89, 0.12, 11.39, 0.06, finish(0xbfc2c7, 0, 0.32), 0, 0.43);
  slab(g, 1, 0.26, 0.1, 0.05, ink, 0, 0, -5.75);
  return g;
}
async function laptop() {
  const g = new T.Group(),
    metal = finish(night, 0.65, 0.33);
  slab(g, 34, 0.98, 23.75, 0.47, metal);
  slab(g, 32, 0.13, 11.5, 0.06, 0x101723, 0, 0.46, -4.93);
  const keys = texture(1536, 552, (c, w, h) => {
    const rows = [
      "esc ☀ ☼ ▦ ⌕ ♩ ☾ ◀ ▷ ▶ ◁ ◇ ◈ ◉",
      "~ 1 2 3 4 5 6 7 8 9 0 - = delete",
      "tab Q W E R T Y U I O P [ ] |",
      "caps A S D F G H J K L ; ’ return",
      "shift Z X C V B N M , . / shift",
      "fn ⌃ ⌥ ⌘ _ ⌘ ⌥ ◀ ↕ ▶",
    ];
    c.textAlign = "center";
    c.textBaseline = "middle";
    rows.forEach((row, i) => {
      const names = row.split(" "),
        weights = names.map((n) => (n === "_" ? 6 : n.length > 1 ? 1.65 : 1));
      let x = 0;
      names.forEach((n, j) => {
        const k = (w * weights[j]) / weights.reduce<number>((a, b) => a + b, 0),
          y = (i * h) / 6;
        c.beginPath();
        c.roundRect(x + 4, y + 4, k - 8, 84, 10);
        c.fillStyle = "#090b10";
        c.fill();
        c.strokeStyle = "#424552";
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = "#eee";
        c.font = n.length > 1 ? "20px sans-serif" : "29px sans-serif";
        c.fillText(n === "_" ? "" : n, x + k / 2, y + 46);
        x += k;
      });
    });
  });
  surface(g, 31.7, 11.4, keys, 0, 0.545, -4.93);
  slab(g, 15, 0.08, 9.42, 0.04, 0x0a111d, 0, 0.48, 6.14);
  slab(g, 14.85, 0.08, 9.27, 0.04, finish(0x17273d, 0.45), 0, 0.5, 6.14);
  slab(g, 6.9, 0.28, 0.26, 0.11, 0x131e2b, 0, 0.31, 11.78);
  for (const x of [-14.9, 14.9])
    for (const z of [-10, 10])
      mesh(g, new T.CylinderGeometry(0.67, 0.66, 0.13, 24), ink, x, -0.53, z);
  const lid = new T.Group();
  g.add(lid);
  lid.position.set(0, 0.37, -11.46);
  lid.rotation.x = -0.32;
  slab(lid, 34, 22.35, 0.44, 0.21, metal, 0, 11.18, 0);
  slab(lid, 33.87, 22.26, 0.14, 0.07, 0x08090a, 0, 11.18, 0.21);
  const photo = new Image();
  photo.src = "/uses/lake.webp";
  await photo.decode();
  const t = texture(1536, 992, (c, w, h) => {
    c.drawImage(photo, 0, 0, w, h);
  });
  mesh(
    lid,
    new T.PlaneGeometry(33, 21.15),
    new T.MeshBasicMaterial({ map: t }),
    0,
    11.42,
    0.293,
  ).name = "screen";
  slab(lid, 4.35, 0.67, 0.12, 0.06, ink, 0, 21.73, 0.31);
  const logo = texture(256, 256, (c) => {
    c.fillStyle = "#101421";
    c.font = "210px -apple-system, sans-serif";
    c.textAlign = "center";
    c.fill(
      new Path2D(
        "M130 71 C94 48 50 64 48 125 Q47 175 85 211 C103 226 118 203 136 209 C158 220 170 219 183 202 Q199 183 207 161 C173 146 166 102 200 83 Q176 49 130 71 M124 57 Q123 21 165 10 Q166 48 124 57",
      ),
    );
  });
  mesh(
    lid,
    new T.PlaneGeometry(5.7, 5.7),
    new T.MeshBasicMaterial({ map: logo, transparent: true }),
    0,
    11.2,
    -0.23,
  ).rotation.y = Math.PI;
  return g;
}
export const objects = {
  mac: laptop,
  pad: paper,
  cup: mug,
  station,
  capsule,
  pod: speaker,
  phones: headphones,
  track: trackpad,
};
