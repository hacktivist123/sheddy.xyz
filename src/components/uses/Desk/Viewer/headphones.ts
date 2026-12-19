import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Sweep a rounded rectangle through a series of cross-sections. The profile
// controls the rolled edges of the aluminium shells and the ear cushions.
type Ring = [number, number, number, (u: number, v: number) => number[]];
function sweep(rings: Ring[], steps = 8) {
  const points: number[] = [],
    indices: number[] = [],
    stride = 4 * (steps + 1);
  rings.forEach(([w, d, r, point], row) => {
    for (let corner = 0; corner < 4; corner++) {
      for (let i = 0; i <= steps; i++) {
        const a = ((corner + i / steps) * Math.PI) / 2;
        const u =
          (corner === 0 || corner === 3 ? 1 : -1) * (w / 2 - r) +
          r * Math.cos(a);
        const v = (corner < 2 ? 1 : -1) * (d / 2 - r) + r * Math.sin(a);
        const p = points.length / 3;
        points.push(...point(u, v));
        if (row) {
          const q = (p + 1) % stride ? p + 1 : p + 1 - stride;
          indices.push(p - stride, p, q, q, q - stride, p - stride);
        }
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function faceTexture(right: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const c = canvas.getContext("2d")!;
  c.scale(80, 80);
  c.translate(3.2, 4);
  c.scale(right ? 1 : -1, 1);
  c.fillStyle = "#e4e4de";
  c.fillRect(-3.2, -4, 6.4, 8);
  function path(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    stroke?: string,
  ) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.lineWidth = 0.026;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  path(-1.04, -2.13, 2.05, 4.26, 0.26, "#d9dad4", "#b7b9b6");
  path(-0.99, -2.08, 2.03, 4.26, 0.26, "#d9dad4", "#fffffb");
  path(
    -3.13,
    -0.83,
    0.54,
    0.54,
    0.025,
    right ? "#eb271b" : "#deded6",
    "#a8a9a8",
  );
  path(2.59, -1, 0.63, 2.05, 0.16, "#999b95", "#fff");
  path(-3.2, 1.01, 0.67, 0.49, 0.18, "#b1b1ac");
  for (const [x, y, r] of [
    [-1.42, -2.45, 0.134],
    [0.93, -2.86, 0.145],
    [1.67, -2.66, 0.137],
    [1.54, 2.63, 0.22],
    [-1.57, 2.82, 0.13],
    [-2.14, -2.85, 0.21],
  ]) {
    path(x - r, y - r, 2 * r, 2 * r, r, "#8b8e88", "#fff");
    path(x - r, y - r, 2 * r, 1.7 * r, r, "#686b68");
  }
  for (const [x, y] of [
    [-0.63, 2.48],
    [-0.3, 2.48],
    [-0.79, 2.78],
    [-0.46, 2.78],
    [0.16, 3.12],
    [2.1, -0.62],
    [2.35, -0.62],
    [2.35, -0.31],
    [2.1, 0],
    [2.35, 0],
  ]) {
    path(x, y, 0.084, 0.084, 0.042, "#232627");
  }
  c.scale(right ? 1 : -1, 1);
  c.rotate(Math.PI / 2);
  c.font = "0.18px monospace";
  c.textAlign = "center";
  c.fillStyle = "#494a49";
  c.fillText("NOTHING  HEADPHONE (1)", 0, right ? 1.69 : -1.51);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function headphones() {
  const g = new T.Group(),
    batches = new Map<T.Material, T.BufferGeometry[]>();
  const transform = new T.Matrix4();
  function finish(
    color: T.ColorRepresentation,
    metalness = 0,
    roughness = 0.5,
  ) {
    return new T.MeshStandardMaterial({ color, metalness, roughness });
  }
  const foam = finish(0x202022, 0, 0.83),
    white = finish(0xc8c9c8, 0.18, 0.31),
    silver = finish(0x999ba0, 0.69, 0.27),
    chrome = finish(0xa0a6ac, 0.8, 0.16),
    rubber = finish(0x131518, 0, 0.69),
    gap = finish(0x08090a),
    grey = finish(0x818485, 0.48, 0.42);
  function add(geo: T.BufferGeometry, material: T.Material) {
    if (!batches.has(material)) batches.set(material, []);
    geo.deleteAttribute("uv");
    geo.applyMatrix4(transform);
    batches.get(material)!.push(geo);
  }
  function profile(rows: [number, number, number, number][], m: T.Material) {
    add(sweep(rows.map(([y, w, d, r]) => [w, d, r, (u, v) => [u, y, v]])), m);
  }
  function shell(
    w: number,
    d: number,
    r: number,
    y: number,
    h: number,
    b: number,
    m: T.Material,
  ) {
    const l = y - h / 2,
      t = y + h / 2;
    profile(
      [
        [l, 0.002, 0.002, 0.001],
        [l, w - 2 * b, d - 2 * b, r - b],
        [l + b * 0.28, w - b * 0.55, d - b * 0.55, r - b * 0.28],
        [l + b, w, d, r],
        [t - b, w, d, r],
        [t - b * 0.28, w - b * 0.55, d - b * 0.55, r - b * 0.28],
        [t, w - 2 * b, d - 2 * b, r - b],
        [t, 0.002, 0.002, 0.001],
      ],
      m,
    );
  }
  function pin(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    m: T.Material,
  ) {
    add(
      new T.CylinderGeometry(r, r, h, r > 0.3 ? 40 : 12).translate(x, y, z),
      m,
    );
  }
  for (const side of [-1, 1]) {
    transform.makeRotationY(-side * 0.095).setPosition(side * 5.09, 0, 5.36);
    const right = side === 1;
    // The pads wrap around the open underside of each cup.
    profile(
      [
        [-0.23, 5.5, 7.3, 2.58],
        [-0.63, 4.85, 6.75, 2.38],
        [-1.72, 4.65, 6.5, 2.28],
        [-2.09, 4.8, 6.75, 2.36],
        [-2.36, 5.4, 7.39, 2.69],
        [-2.45, 6.43, 8.4, 3.1],
        [-2.36, 7.5, 9.45, 3.34],
        [-2.12, 8.06, 10.06, 3.6],
        [-1.72, 8.32, 10.36, 3.66],
        [-1.24, 8.36, 10.4, 3.66],
        [-0.8, 8.19, 10.23, 3.45],
        [-0.49, 7.6, 9.74, 3.2],
        [-0.34, 7, 9.15, 3],
        [-0.23, 5.5, 7.3, 2.58],
      ],
      foam,
    );
    shell(7.93, 10, 2.3, -0.31, 0.21, 0.064, rubber);
    shell(8.45, 10.65, 2.04, 0.38, 1.29, 0.18, white);
    shell(6.94, 8.64, 3.46, 1.034, 0.06, 0.025, grey);
    shell(6.78, 8.48, 3.38, 1.05, 0.14, 0.03, rubber);
    shell(6.64, 8.37, 3.31, 1.56, 1.04, 0.1, silver);
    shell(6.69, 8.42, 3.34, 2.04, 0.24, 0.105, chrome);
    shell(6.44, 8.17, 3.21, 2.13, 0.099, 0.04, grey);

    const outline = new T.Shape();
    outline.absarc(0, 0.87, 3.14, 0, Math.PI, false);
    outline.absarc(0, -0.87, 3.14, Math.PI, Math.PI * 2, false);
    const plate = new T.ShapeGeometry(outline, 26);
    const uv = plate.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + uv.getX(i) / 6.4, 0.5 + uv.getY(i) / 8);
    const face = new T.Mesh(plate, finish(0xc1c1be, 0.09, 0.43));
    face.material.map = faceTexture(right);
    face.rotation.x = -Math.PI / 2;

    for (const z of [-1.05, 1.05]) {
      pin(0, 2.2, z, 0.79, 0.034, grey);
      pin(0, 2.22, z, 0.732, 0.029, silver);
    }
    if (right) {
      pin(3.02, 1.048, -3.82, 0.39, 0.09, grey);
      pin(3.02, 1.1, -3.82, 0.347, 0.113, white);
      add(
        new T.CylinderGeometry(0.26, 0.26, 0.97, 20)
          .rotateX(Math.PI / 2)
          .translate(4.18, 0.4, -1.06),
        silver,
      );
      add(new T.BoxGeometry(0.19, 0.27, 1.22).translate(4.22, 0.4, 0.65), grey);
      add(new T.BoxGeometry(0.1, 0.27, 1.1).translate(4.32, 0.4, 0.65), white);
      add(new T.BoxGeometry(0.96, 0.35, 0.04).translate(0, 0.43, 5.33), gap);
      add(
        new T.CylinderGeometry(0.225, 0.225, 0.04, 16)
          .rotateX(Math.PI / 2)
          .translate(1.76, 0.43, 5.33),
        gap,
      );
    }
    const link = new T.CatmullRomCurve3(
      [
        [0, 1.78, -3.98],
        [0, 1.78, -5.4],
        [0, 1.57, -5.76],
        [0, 0.02, -5.79],
        [0, -0.12, -6.04],
        [0, -0.12, -6.48],
      ].map((p) => new T.Vector3(...p)),
    );
    add(new T.TubeGeometry(link, 24, 0.24, 10, false), rubber);
    face.position.y = 2.19;
    face.applyMatrix4(transform);
    g.add(face);
  }
  transform.identity();
  function flush(parent: T.Object3D) {
    for (const [mat, parts] of batches) {
      const merged = mergeGeometries(parts);
      parent.add(new T.Mesh(merged, mat));
      parts.forEach((geo) => geo.dispose());
    }
    batches.clear();
  }
  // The sliders sleeve a thin, continuous inner band.
  function arc(
    start: number,
    end: number,
    thickness: number,
    width: number,
    offset: number,
    m: T.Material,
  ) {
    const rings: Ring[] = [];
    const n = Math.ceil((end - start) * 24);
    for (let i = 0; i <= n; i++) {
      const angle = start + ((end - start) * i) / n;
      const x = Math.sin(angle),
        z = -Math.cos(angle);
      const scale =
        i === 0 || i === n ? 0.001 : i === 1 || i === n - 1 ? 0.96 : 1;
      rings.push([
        thickness * scale,
        width * scale,
        Math.min(thickness / 2 - 0.005, 0.33) * scale,
        (u, v) => [
          x * (5.68 + z * z * 2.05 + offset + u),
          -v - 0.12,
          z * (9.94 + offset + u) - 0.59,
        ],
      ]);
    }
    add(sweep(rings, 4), m);
  }
  arc(-1.48, 1.48, 0.36, 2.19, 0, white);
  arc(-0.73, 0.73, 0.83, 2.15, -0.58, foam);
  for (const s of [-1, 1]) {
    arc(s * 1.26 - 0.375, s * 1.26 + 0.375, 0.86, 2.44, 0, white);
  }
  flush(g);
  return g;
}
