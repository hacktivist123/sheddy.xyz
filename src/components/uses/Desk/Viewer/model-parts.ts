import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export type SurfaceMaterial = T.Material | T.Material[] | T.ColorRepresentation;
export function finish(
  color: T.ColorRepresentation,
  metalness = 0,
  roughness = 0.48,
  map: T.Texture | null = null,
) {
  return new T.MeshStandardMaterial({ color, metalness, roughness, map });
}
export function mesh(
  g: T.Object3D,
  geo: T.BufferGeometry,
  m: SurfaceMaterial,
  x: number,
  y: number,
  z: number,
) {
  const item = new T.Mesh(
    geo,
    Array.isArray(m) || m instanceof T.Material ? m : finish(m),
  );
  item.position.set(x, y, z);
  g.add(item);
  return item;
}
export function slab(
  g: T.Object3D,
  w: number,
  h: number,
  d: number,
  r: number,
  m: SurfaceMaterial,
  x = 0,
  y = 0,
  z = 0,
) {
  return mesh(g, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
}
export function texture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!, w, h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function surface(
  g: T.Object3D,
  w: number,
  d: number,
  t: T.Texture,
  x: number,
  y: number,
  z: number,
) {
  const p = mesh(
    g,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: t, transparent: true }),
    x,
    y,
    z,
  );
  p.rotation.x = -Math.PI / 2;
  return p;
}
export function lathe(
  g: T.Object3D,
  points: [number, number][],
  m: SurfaceMaterial,
) {
  const curve = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)));
  return mesh(g, new T.LatheGeometry(curve.getPoints(80), 96), m, 0, 0, 0);
}
export function disc(g: T.Object3D, r: number, y: number, m: SurfaceMaterial) {
  return mesh(g, new T.CylinderGeometry(r, r, 0.04, 96), m, 0, y, 0);
}
export function mug() {
  const g = new T.Group();
  const glaze = finish(0xe5d6bd, 0, 0.24);
  lathe(
    g,
    [
      [0, -4.7],
      [3, -4.7],
      [3.36, -4.6],
      [3.55, -4.2],
      [4.17, 3.9],
      [4.2, 4.58],
      [4.1, 4.7],
      [3.94, 4.66],
      [3.9, 4.4],
      [3.25, -3.8],
      [3, -4],
      [0, -4],
    ],
    glaze,
  );
  const curve = new T.CatmullRomCurve3(
    [
      [3.8, 2.65],
      [5.8, 2.7],
      [6.55, 1.55],
      [6.22, -0.6],
      [4.76, -2.2],
      [3.45, -2.55],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  );
  mesh(g, new T.TubeGeometry(curve, 56, 0.54, 18, false), glaze, 0, 0, 0);
  const coffee = texture(512, 512, (c) => {
    const grad = c.createRadialGradient(256, 256, 10, 256, 256, 256);
    for (const [v, col] of [
      [0, "#86481e"],
      [0.68, "#ad6228"],
      [0.93, "#d39651"],
      [0.975, "#b7682c"],
      [1, "#371301"],
    ] as const)
      grad.addColorStop(v, col);
    c.fillStyle = grad;
    c.fillRect(0, 0, 512, 512);
    // Keep the crema pattern stable as the camera moves between the two mugs.
    for (let i = 0; i < 12000; i++) {
      const x = (i * 177.618) % 512,
        y = (i * i * 1.243) % 512;
      c.fillStyle = i % 3 ? "#53240228" : "#ffe2ad4f";
      c.fillRect(x, y, 1.5, 1.5);
    }
    c.fillStyle = "#f1c482";
    for (let i = 0; i < 460; i++) {
      const a = i * 1.58,
        r = 244 + Math.sin(i * 4) * 6;
      c.beginPath();
      c.arc(256 + r * Math.cos(a), 256 + r * Math.sin(a), 1 + (i % 3), 0, 7);
      c.fill();
    }
  });
  disc(g, 3.87, 3.18, finish(0xffffff, 0, 0.58, coffee)).name = "coffee";
  return g;
}
