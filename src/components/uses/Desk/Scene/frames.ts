import * as T from "three";

function surface(
  w: number,
  h: number,
  paint: (g: CanvasRenderingContext2D, r: () => number) => void,
  noise: number | Int8Array,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: !!noise })!;
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  paint(g, rand);
  if (noise) {
    const p = g.getImageData(0, 0, w, h);
    for (let j = 0; j < p.data.length; j += 4) {
      const d = typeof noise === "number" ? (rand() - 0.5) * noise : noise[j / 4];
      for (let k = 0; k < 3; k++) p.data[j + k] += d;
    }
    g.putImageData(p, 0, 0);
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// Paint a frame at a time while the model downloads.
export async function certificates() {
  const badge = await Promise.all(
    ["badge", "agents", "platform", "aws"].map(async (key) => {
      const img = new Image();
      img.src = "/uses/badges/" + key + ".webp";
      return img.decode().then(
        () => img,
        () => undefined,
      );
    }),
  );
  // Each sheet uses the same seeded grain. Generate it once for all five frames.
  const grain = new Int8Array(1024 * 744);
  let seed = 7;
  for (let j = 0; j < grain.length; j++) {
    seed = (seed * 16807) % 2147483647;
    grain[j] = Math.round((seed / 2147483647 - 0.5) * 14);
  }
  const papers = [];
  for (let i = 0; i < 5; i++) {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );
    const paper = surface(
      1024,
      744,
      (g) => {
        g.fillStyle = "#e9e2d2";
        g.fillRect(0, 0, 1024, 744);
        g.shadowColor = "#6047238a";
        g.shadowBlur = 12;
        g.shadowOffsetY = 4;
        g.fillStyle = "#f6f9f8";
        g.fillRect(58, 54, 908, 636);
        g.shadowBlur = g.shadowOffsetY = 0;
        const ink = "#174960";
        g.fillStyle = ink;
        g.fillRect(84, 79, 856, 4);
        g.textAlign = "center";
        if (i !== 1) {
          g.fillStyle = "white";
          g.fillRect(58, 54, 908, 636);
          const image = badge[i === 0 ? 3 : i - 2];
          if (image) g.drawImage(image, 324, 77, 376, 376);
          g.fillStyle = "#122e43";
          g.font = "bold 48px Georgia";
          g.fillText("Shedrack Akintayo", 512, 521);
          g.font = "32px Arial";
          g.fillText(
            i === 0
              ? "AWS Certified Cloud Practitioner"
              : i === 2
                ? "CNCF Ambassador · The Linux Foundation"
                : "Program Committee · The Linux Foundation",
            512,
            603,
            800,
          );
        } else {
          for (let k = 0; k < 6; k++) {
            g.save();
            g.translate(512, 183);
            g.rotate((k * Math.PI) / 3);
            g.fillStyle = k % 2 ? "#248195" : "#efb733";
            g.fillRect(-19, -59, 38, 32);
            g.restore();
          }
          g.font = "bold 53px Georgia";
          g.fillText("Cilium Lab Champion", 512, 336, 810);
          g.font = "italic 49px Georgia";
          g.fillText("Shedrack Akintayo", 512, 450);
          g.font = "bold 27px Arial";
          g.fillText("20 LABS", 512, 582);
          g.fillStyle = "#228098";
          g.fillRect(427, 625, 170, 6);
        }
        const glaze = g.createLinearGradient(0, 0, 960, 550);
        for (const [t, a] of [
          [0, 0.22],
          [0.35, 0.04],
          [0.351, 0.16],
          [0.56, 0.025],
          [1, 0],
        ] as const)
          glaze.addColorStop(t, "rgba(255,255,255," + a + ")");
        g.fillStyle = glaze;
        g.fillRect(0, 0, 1024, 744);
      },
      grain,
    );
    papers.push(paper);
  }
  return papers;
}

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
  papers: T.Texture[],
) {
  const plaster = surface(
    1024,
    1024,
    (g, r) => {
      const light = g.createLinearGradient(0, 0, 760, 380);
      light.addColorStop(0, "#f3ebd9");
      light.addColorStop(0.45, "#e1d5c3");
      light.addColorStop(1, "#d8ccba");
      g.fillStyle = light;
      g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 16000; i++) {
        g.fillStyle = r() > 0.5 ? "#fffffc20" : "#5643370c";
        g.fillRect(r() * 1024, r() * 1024, r() * 5, 1);
      }
    },
    17,
  );
  box(-2.78, 0.377, rear - 0.048, 3.04, 2.26, 0.105, 0xb3adc5, plaster);

  const oak = surface(
    512,
    64,
    (g, r) => {
      g.fillStyle = "#573827";
      g.fillRect(0, 0, 512, 64);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = r() > 0.48 ? "#c5936040" : "#2613073d";
        g.fillRect(r() * 500 - 220, r() * 64, r() * 400 + 80, 1);
      }
    },
    16,
  );
  const shadow = surface(
    512,
    384,
    (g) => {
      g.shadowColor = "#271608ac";
      g.shadowBlur = 21;
      g.shadowOffsetX = 9;
      g.shadowOffsetY = 14;
      g.fillRect(51, 38, 410, 303);
    },
    0,
  );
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
