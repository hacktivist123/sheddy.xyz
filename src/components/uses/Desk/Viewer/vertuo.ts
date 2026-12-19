import * as T from "three";
import {
  type SurfaceMaterial,
  finish,
  mesh,
  slab,
  texture,
  surface,
  mug,
} from "./model-parts";

const black = 0x121215;
function cylinder(
  g: T.Object3D,
  r: number,
  h: number,
  y: number,
  z: number,
  material: SurfaceMaterial,
  x = 0,
) {
  return mesh(g, new T.CylinderGeometry(r, r, h, 64), material, x, y, z);
}
function shell(
  g: T.Object3D,
  rear: number,
  front: number,
  r: number,
  y: number,
  height: number,
  material: SurfaceMaterial,
) {
  const shape = new T.Shape();
  shape.absarc(0, -rear, r, 0, Math.PI, false);
  shape.absarc(0, -front, r, Math.PI, 2 * Math.PI, false);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: height,
    bevelThickness: 0.09,
    bevelSize: 0.09,
    bevelSegments: 3,
    curveSegments: 32,
  });
  geo.rotateX(-Math.PI / 2);
  return mesh(g, geo, material, 0, y, 0);
}
function badge(
  g: T.Object3D,
  label: string,
  z: number,
  y: number,
  width: number,
) {
  const t = texture(512, 96, (c) => {
    c.fillStyle = "#efefed";
    c.textAlign = "center";
    c.font = "bold 71px Georgia";
    c.fillText(label, 256, 76, 492);
  });
  const geometry = new T.PlaneGeometry(width, (width * 96) / 512, 32);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setZ(i, Math.sqrt(6.58 ** 2 - p.getX(i) ** 2) - 6.58);
  mesh(
    g,
    geometry,
    new T.MeshBasicMaterial({ map: t, transparent: true }),
    0,
    y,
    z,
  );
}

export function capsule() {
  const g = new T.Group();
  const foil = finish(0xd6dade, 0.84, 0.27);
  const geo = new T.SphereGeometry(
    2.57,
    96,
    48,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  const points = geo.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const a = Math.atan2(points.getX(i), points.getZ(i));
    const r =
      1 -
      0.026 *
        Math.pow(Math.cos(5 * a), 30) *
        Math.sin(Math.acos(Math.min(1, points.getY(i) / 2.57)));
    points.setXYZ(
      i,
      points.getX(i) * r,
      points.getY(i) * 0.94,
      points.getZ(i) * r,
    );
  }
  geo.computeVertexNormals();
  mesh(g, geo, finish(0xc98124, 0.78, 0.32), 0, 0.08, 0);
  cylinder(g, 3, 0.12, 0, 0, foil);
  mesh(
    g,
    new T.TorusGeometry(2.96, 0.052, 8, 96),
    foil,
    0,
    0.055,
    0,
  ).rotation.x = Math.PI / 2;
  const label = texture(512, 512, (c) => {
    c.fillStyle = "#dededc";
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    c.fillStyle = "#231d1b";
    for (let i = 0; i < 260; i++) {
      c.rotate((2 * Math.PI) / 260);
      if ((i * 19) % 29 < 16) c.fillRect(-2, 221, 4, 28);
    }
    c.textAlign = "center";
    c.font = "bold italic 126px Georgia";
    c.fillText("N", 0, 8);
    c.font = "bold 26px Arial";
    c.fillText("DOUBLE ESPRESSO", 0, 65);
    c.fillText("DOLCE", 0, 98);
  });
  mesh(
    g,
    new T.CircleGeometry(2.94, 80),
    new T.MeshBasicMaterial({ map: label }),
    0,
    -0.065,
    0,
  ).rotation.x = Math.PI / 2;
  g.traverse((o) => (o.name = "dolce"));
  return g;
}

export function station() {
  const g = new T.Group(),
    machine = new T.Group(),
    lid = new T.Group();
  g.add(machine);
  machine.add(lid);
  const satin = finish(black, 0.27, 0.39),
    gloss = finish(0x09090b, 0.38, 0.25),
    rubber = finish(0x080808, 0, 0.76);
  shell(machine, -8, -1.5, 6.48, 0.35, 13.5, satin);
  shell(machine, -8, -1.5, 6.33, 0.1, 0.36, rubber);
  shell(machine, -8, 6.85, 6.5, 14, 3.22, gloss);
  shell(machine, -8, 6.85, 6.32, 17.27, 0.22, rubber);
  for (const x of [-6.58, 6.58])
    slab(machine, 0.05, 13.45, 0.07, 0.02, black, x, 7.2, -6.8);
  const glass = finish(0xbcc6ce, 0.22, 0.21);
  glass.transparent = true;
  glass.opacity = 0.32;
  glass.side = T.DoubleSide;
  cylinder(machine, 4.48, 14, 8.2, -17.2, glass);
  cylinder(machine, 4.48, 1.2, 0.7, -17.2, gloss);
  cylinder(machine, 4.5, 0.45, 15.36, -17.2, glass);
  cylinder(
    machine,
    4.28,
    8,
    5.35,
    -17.2,
    new T.MeshStandardMaterial({
      color: 0xabc6de,
      transparent: true,
      opacity: 0.25,
    }),
  );
  cylinder(machine, 1.05, 0.65, 13.63, 11.15, gloss);
  cylinder(machine, 0.48, 0.38, 13.17, 11.15, rubber);
  cylinder(machine, 4.95, 2.45, 1.35, 10.8, satin);
  cylinder(machine, 4.75, 0.25, 2.66, 10.8, gloss);
  for (let i = -7; i <= 7; i++)
    slab(
      machine,
      0.26,
      0.07,
      2 * Math.sqrt(20 - (i * 0.57) ** 2),
      0.03,
      rubber,
      i * 0.57,
      2.81,
      10.8,
    );
  cylinder(machine, 3.64, 0.18, 17.56, 6.8, satin);
  cylinder(machine, 3.05, 0.18, 17.67, 6.8, rubber);
  lid.position.set(0, 17.5, -9);
  const rib = texture(8, 256, (c) => {
    c.fillStyle = "#eee";
    c.fillRect(0, 0, 8, 256);
    c.fillStyle = "#888";
    for (let i = 0; i < 256; i += 8) c.fillRect(0, i, 8, 2);
  });
  rib.wrapS = rib.wrapT = T.RepeatWrapping;
  rib.repeat.set(1, 1 / 6);
  const ridged = finish(0x252528, 0.26, 0.39, rib);
  ridged.bumpMap = rib;
  ridged.bumpScale = 0.024;
  shell(lid, 1, 15.85, 6.5, 0.15, 5.97, [satin, ridged]);
  badge(lid, "NESPRESSO", 22.5, 2.25, 4.95);
  cylinder(lid, 3.25, 0.28, 0, 15.8, gloss);
  mesh(lid, new T.CylinderGeometry(2.79, 4.18, 1.44, 80), satin, 0, 6.88, 15.8);
  cylinder(lid, 2.64, 0.13, 7.64, 15.8, gloss);
  cylinder(lid, 1.28, 0.11, 7.72, 15.8, finish(0x303133, 0.28));
  const lock = new T.Group();
  lid.add(lock);
  lock.position.set(0, 6.85, 15.8);
  slab(lock, 1.12, 1.27, 4.45, 0.35, gloss, 0, 0, 4.45);
  const ring = mesh(
    lid,
    new T.TorusGeometry(1.3, 0.058, 8, 48),
    new T.MeshBasicMaterial({ color: 0xb2b6b6 }),
    0,
    7.78,
    15.8,
  );
  ring.rotation.x = Math.PI / 2;
  const cup = mug(),
    pod = capsule();
  g.add(cup, pod);
  cup.scale.setScalar(0.87);
  cup.position.set(0, 6.9, 11.15);
  pod.position.set(-12, 0.17, 10.5);
  const liquid = cup.getObjectByName("coffee")!;
  liquid.position.y = -3.8;
  liquid.scale.setScalar(0.83);
  const pour = cylinder(
    machine,
    0.096,
    1,
    13,
    11.15,
    finish(0x9a501d, 0, 0.25),
  );
  pour.visible = false;
  const shade = texture(256, 256, (c) => {
    const a = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    a.addColorStop(0, "#21150670");
    a.addColorStop(0.58, "#2d1d0d44");
    a.addColorStop(1, "#321e0b00");
    c.fillStyle = a;
    c.fillRect(0, 0, 256, 256);
  });
  surface(machine, 21, 42, shade, 0, 0, -3);
  surface(machine, 13, 13, shade, 0, 0, 10.8);
  const contact = surface(g, 8, 8, shade, -12, 0, 10.5);
  g.userData = { machine, lid, lock, ring, cup, pod, liquid, pour, contact };
  return g;
}

export function resetStation(model: T.Object3D) {
  const { machine, lid, lock, ring, cup, pod, liquid, pour, contact } =
    model.userData;
  machine.scale.setScalar(1);
  machine.position.set(0, 0, 0);
  pod.scale.setScalar(1);
  contact.scale.setScalar(1);
  lid.rotation.x = 0;
  lock.rotation.y = -0.58;
  ring.material.color.set(0xb2b6b6);
  cup.position.set(0, 6.9, 11.15);
  pod.position.set(-12, 0.17, 10.5);
  pod.rotation.x = 0;
  pod.visible = contact.visible = true;
  liquid.position.y = -3.8;
  liquid.scale.setScalar(0.83);
  pour.visible = false;
}

// The capsule travels over the open head, then drops foil-side up into the holder.
export function extraction(tl: gsap.core.Timeline, model: T.Object3D) {
  const { lid, lock, ring, cup, pod, liquid, pour, contact } = model.userData;
  const fill = { amount: 0 };
  tl.to(lock.rotation, { y: 0, duration: 0.23 })
    .to(lid.rotation, { x: -0.63, duration: 0.56, ease: "power2.inOut" })
    .set(contact, { visible: false }, 0.35)
    .to(pod.position, { y: 23, z: 7, duration: 0.87, ease: "power2.out" }, 0.35)
    .to(
      pod.rotation,
      { x: Math.PI, duration: 0.87, ease: "power2.inOut" },
      0.35,
    )
    .to(
      pod.position,
      { x: 0, z: 6.8, duration: 0.59, ease: "power2.inOut" },
      0.91,
    )
    .to(pod.position, { y: 17.81, duration: 0.29, ease: "power2.in" })
    .to(lid.rotation, { x: 0, duration: 0.48, ease: "power2.inOut" })
    .to(lock.rotation, { y: -0.58, duration: 0.23 })
    .set(pod, { visible: false })
    .call(() => {
      ring.material.color.set(0xf5ffff);
      document.dispatchEvent(new Event("vertuo:start"));
    })
    .set(pour, { visible: true }, "+=.5")
    .to(fill, {
      amount: 1,
      duration: 2.1,
      ease: "sine.inOut",
      onUpdate() {
        const v = fill.amount;
        liquid.position.y = -3.8 + 6.98 * v;
        liquid.scale.setScalar(0.83 + 0.17 * v);
        const h = 13 - cup.position.y - liquid.position.y * cup.scale.y;
        pour.position.y = 13 - h / 2;
        pour.scale.set(0.92 + 0.16 * Math.sin(v * 65), h, 1);
      },
    })
    .set(pour, { visible: false })
    .to(cup.position, { z: 15, duration: 0.64, ease: "power2.inOut" }, "+=.15");
}
