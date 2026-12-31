import { gallery, type GalleryTextures } from "./frames";
import * as T from "three";
import { skyline } from "./skyline";

export function room(
  scene: T.Scene,
  desktop: T.Box3,
  art: GalleryTextures,
  sky: HTMLCanvasElement | OffscreenCanvas | ImageBitmap,
  daytime: boolean,
) {
  const group = new T.Group();
  scene.add(group);
  const rear = desktop.min.z,
    top = desktop.max.y,
    floor = top - 0.762;
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: T.ColorRepresentation,
    map: T.Texture | null = null,
  ) {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ color, map }),
    );
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }
  function texture(canvas: HTMLCanvasElement | OffscreenCanvas | ImageBitmap) {
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const trim = 0x424256,
    wall = 0x625c6b;
  let view = texture(sky);
  // Extend the sky and water across oblique views without stretching the skyline.
  view.repeat.set(3, 4.2);
  view.offset.set(-1, -1.4);
  const windowView = box(0, 0.28, -2.5, 24, 21, 0.01, 0xffffff, view);
  // Wall and window share the back edge of the actual tabletop.
  const z = rear - 0.06;
  box(0, floor + 0.38, z, 18, 0.78, 0.12, wall);
  box(0, top - 0.016, rear - 0.061, 2.72, 0.032, 0.124, 0x686379);
  box(0, top + 0.016, z, 2.72, 0.032, 0.06, trim);
  box(0, top + 0.002, rear - 0.014, 2.72, 0.004, 0.03, 0x938e84);
  box(0, floor + 0.043, rear + 0.009, 18, 0.086, 0.019, trim);
  box(0, 5.25, z, 18, 8, 0.12, wall);
  box(0, 1.24, z, 2.7, 0.046, 0.09, trim);
  // Share geometry and draw each run of repeated pieces in one call.
  function repeatBoxes(count: number, w: number, h: number, d: number) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial(),
      count,
    );
    group.add(mesh);
    return (i: number, x: number, y: number, z: number, color: T.Color) => {
      mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, z));
      mesh.setColorAt(i, color);
    };
  }
  for (const side of [-1, 1]) {
    box(side * 0.94, 0.63, z, 0.035, 1.25, 0.065, trim);
    box(side * 0.94 + 0.016, 0.63, z + 0.034, 0.004, 1.25, 0.004, 0x625876);
    box(side * 5.26, 1, z, 8, 5, 0.12, wall);
    const fold = repeatBoxes(18, 0.029, 2.4, 0.061);
    for (let i = 0; i < 18; i++) {
      const t = (Math.cos(i * 0.9) + 1) * 0.5;
      const col = new T.Color(0x716b82).multiplyScalar(0.48 + 0.57 * t);
      fold(i, side * (1.11 + i * 0.026), 0.5, rear + 0.018 + t * 0.064, col);
    }
    box(side * 9, 2, 5, 0.12, 8, 12, wall);
  }
  // Soft occlusion from the tabletop on plaster and beneath the feet.
  function shade(
    w: number,
    h: number,
    x: number,
    y: number,
    depth: number,
    horizontal: boolean,
  ) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.scale(2, 1);
    const g = ctx.createRadialGradient(
      128,
      horizontal ? 128 : 0,
      0,
      128,
      horizontal ? 128 : 0,
      128,
    );
    g.addColorStop(0, "#20161099");
    g.addColorStop(0.62, "#291b1338");
    g.addColorStop(1, "#291b1300");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: texture(c),
        transparent: true,
        depthWrite: false,
      }),
    );
    if (horizontal) m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, depth);
    group.add(m);
  }
  shade(2.27, 0.54, 0, top - 0.27, rear + 0.002, false);
  box(0, floor - 0.02, rear + 6, 18, 0.04, 12, 0x312837);
  const plank = repeatBoxes(121, 0.149, 0.025, 12);
  for (let j = -60; j <= 60; j++)
    plank(
      j + 60,
      j * 0.15,
      floor - 0.012,
      rear + 6,
      new T.Color(0x342939).multiplyScalar(0.89 + 0.065 * Math.sin(j * 14)),
    );
  shade(2.48, 1.46, 0, floor + 0.001, 0, true);
  for (const side of [-1, 1])
    shade(0.24, 0.9, side * 0.568, floor + 0.002, 0, true);
  const blinds = new T.Group();
  blinds.position.y = 1.84;
  group.add(blinds);
  for (let i = 0; i < 26; i++)
    blinds.add(
      box(
        0,
        1.275 - i * 0.05,
        z + 0.016,
        2.61,
        0.05,
        0.019,
        i % 2 ? 0x91899c : 0xa79db1,
      ),
    );

  const finishes = new Map([
    [trim, 0xe8e3d9],
    [wall, 0xd8ccba],
    [0x686379, 0xdad4cb],
    [0x342939, 0x96704f],
    [0x91899c, 0xe5dfd4],
    [0xa79db1, 0xf2ecdf],
    [0xb3adc5, 0xffffff],
  ]);
  const frames = gallery(box, rear, art);
  const colors: [T.Color, T.Color, T.Color][] = [];
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const color = o.material?.color;
    if (!color) return;
    const light = finishes.get(color.getHex());
    if (light) colors.push([color, color.clone(), new T.Color(light)]);
    else if (
      o.geometry.parameters.depth === 12 ||
      o.geometry.parameters.depth === 0.061
    )
      colors.push([color, color.clone(), color.clone().multiplyScalar(2.1)]);
  });
  function illuminate(day: boolean) {
    if (day !== daytime) {
      const next = texture(skyline(day));
      next.repeat.copy(view.repeat);
      next.offset.copy(view.offset);
      windowView.material.map = next;
      view.dispose();
      if (typeof ImageBitmap !== "undefined" && view.image instanceof ImageBitmap) view.image.close();
      view = next;
      daytime = day;
    }
    for (const [color, dark, light] of colors) color.copy(day ? light : dark);
  }
  return { group, blinds, frames, illuminate };
}
