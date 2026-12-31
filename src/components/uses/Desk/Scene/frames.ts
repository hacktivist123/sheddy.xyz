import * as T from "three";
import { paintGallery } from "./gallery-art";

async function artwork() {
  const urls = ["badge", "agents", "platform", "aws"].map(
    (key) => "/uses/badges/" + key + ".webp",
  );
  if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
    let worker: Worker | undefined;
    try {
      const painter = new Worker(
        new URL("./gallery.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker = painter;
      return await new Promise<{
        papers: ImageBitmap[];
        plaster: ImageBitmap;
        oak: ImageBitmap;
        shadow: ImageBitmap;
      }>((resolve, reject) => {
        painter.onmessage = ({ data }) => (data ? resolve(data) : reject());
        painter.onerror = painter.onmessageerror = reject;
        painter.postMessage(urls);
      });
    } catch {
      return loadOnPage(urls);
    } finally {
      worker?.terminate();
    }
  }
  return loadOnPage(urls);
}

async function loadOnPage(urls: string[]) {
  const badges = await Promise.all(
    urls.map(async (url) => {
      const img = new Image();
      img.src = url;
      return img.decode().then(
        () => img,
        () => undefined,
      );
    }),
  );
  return paintGallery(badges);
}

export async function certificates() {
  const { papers, plaster, oak, shadow } = await artwork();
  function texture(image: HTMLCanvasElement | OffscreenCanvas | ImageBitmap) {
    const t = new T.CanvasTexture(image);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  return {
    papers: papers.map(texture),
    plaster: texture(plaster),
    oak: texture(oak),
    shadow: texture(shadow),
  };
}

export type GalleryTextures = Awaited<ReturnType<typeof certificates>>;

export function gallery(
  box: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    map?: T.Texture,
  ) => T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>,
  rear: number,
  { papers, plaster, oak, shadow }: GalleryTextures,
) {
  box(-2.78, 0.377, rear - 0.048, 3.04, 2.26, 0.105, 0xb3adc5, plaster);
  const items: T.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const x = -2.31 + [0.22, -0.22, 0, 0.44, -0.44][i],
      y = i >= 2 ? 0.683 : 0.337,
      w = 0.394,
      h = 0.29;
    const shade = box(
      x,
      y,
      rear + 0.006,
      w * 1.25,
      h * 1.26,
      0.001,
      0xffffff,
      shadow,
    );
    shade.geometry.dispose();
    shade.geometry = new T.PlaneGeometry(w * 1.25, h * 1.26);
    shade.material.transparent = true;
    shade.material.depthWrite = false;
    const frame = box(x, y, rear + 0.019, w, h, 0.026, 0x382b24);
    items.push(frame);
    for (const side of [-1, 1]) {
      box(
        x,
        y + (side * (h - 0.012)) / 2,
        rear + 0.033,
        w,
        0.012,
        0.009,
        side > 0 ? 0xfff9df : 0xcbbaaf,
        oak,
      );
      const rail = box(
        x + (side * (w - 0.012)) / 2,
        y,
        rear + 0.033,
        h - 0.024,
        0.012,
        0.009,
        side < 0 ? 0xffffff : 0xbcb5af,
        oak,
      );
      rail.rotation.z = Math.PI / 2;
    }
    box(x, y, rear + 0.033, w - 0.024, h - 0.024, 0.001, 0xffffff, papers[i]);
    const glass: T.Mesh = box(
      x,
      y,
      rear + 0.035,
      w - 0.024,
      h - 0.024,
      0.001,
      0xffffff,
    );
    glass.material = new T.MeshStandardMaterial({
      transparent: true,
      opacity: 0.07,
      roughness: 0.18,
      depthWrite: false,
    });
  }
  return items;
}
