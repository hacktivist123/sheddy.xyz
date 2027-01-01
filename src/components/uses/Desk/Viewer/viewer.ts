import { gsap } from "gsap";
import { resetStation, extraction } from "./vertuo";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { objects } from "./models";

export type DeskViewer = ReturnType<typeof viewer>;
type ObjectName = keyof typeof objects;
const surfaces: Partial<Record<ObjectName, string>> = {
  pod: "touch",
  cup: "coffee",
  station: "dolce",
};
const poses = {
  mac: [0.56, 0, 42],
  cup: [0.85, -0.45, 15],
  station: [0.32, 0.56, 44],
  capsule: [0.44, 0.3, 8],
  pad: [0.99, 0.19, 34],
  track: [0.88, -0.14, 21],
  phones: [0.97, -0.26, 28],
  pod: [0.58, 0, 13],
};
export function isObjectName(name: string | undefined): name is ObjectName {
  return !!name && Object.hasOwn(objects, name);
}

export function viewer(
  canvas: HTMLCanvasElement,
  onZoom?: (value: number) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 300);
  const scene = new T.Scene(),
    room = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.04, 0.1, 100);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.74;
  room.dispose();
  pm.dispose();
  const key = new T.DirectionalLight(0xfff5e7, 1.42);
  key.position.set(-4, 7, 3);
  scene.add(key);
  const rim = new T.DirectionalLight(0xe2f1ff, 1.07);
  rim.position.set(2, 4, -6);
  scene.add(rim);
  const models = new Map<keyof typeof objects, Promise<T.Object3D>>();
  let model: T.Object3D,
    angle: number,
    elevation: number,
    size: number,
    id: keyof typeof objects;
  function draw() {
    const distance = size * 2.25,
      d = distance * Math.cos(elevation);
    camera.position.set(
      d * Math.sin(angle),
      distance * Math.sin(elevation),
      d * Math.cos(angle),
    );
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  function resize(w: number, h: number, dpr = Math.min(2, devicePixelRatio)) {
    if (!w || !h || !model) return;
    const scale = Math.min(dpr, 1400 / Math.max(w, h));
    renderer.setSize(w * scale, h * scale, false);
    camera.aspect = w / h;
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(1, h / w) / 4.5));
    camera.updateProjectionMatrix();
    draw();
  }
  let cupPose: { angle: number; elevation: number; size: number };
  let motion: gsap.core.Timeline | null;
  let targetZoom = 1;
  function stop() {
    gsap.killTweensOf(camera);
    motion?.kill();
    motion = null;
  }
  async function show(name: keyof typeof objects, poster = false) {
    stop();
    if (id === "cup") cupPose = { angle, elevation, size };
    id = name;
    if (!models.has(name)) models.set(name, Promise.resolve(objects[name]()));
    const next = await models.get(name)!;
    if (id !== name) return;
    if (model) scene.remove(model);
    model = next;
    scene.add(model);
    if (name === "station") resetStation(model);
    const bounds = new T.Box3().setFromObject(model);
    model.position.sub(bounds.getCenter(new T.Vector3()));
    [elevation, angle, size] = poses[name];
    if (name === "station") {
      model.position.set(1, -12.4, 2);
      size = 42;
    } else if (!poster)
      size = Math.max(
        size,
        bounds.getBoundingSphere(new T.Sphere()).radius * 2.03,
      );
    camera.near = name === "mac" ? size : 0.1;
    targetZoom = camera.zoom = 1;
    onZoom?.(1);
    resize(canvas.clientWidth, canvas.clientHeight);
  }
  function updateZoom() {
    camera.updateProjectionMatrix();
    draw();
  }
  function zoom(factor: number, immediate = false) {
    const from = immediate ? camera.zoom : targetZoom;
    const next = T.MathUtils.clamp(from / factor, 1, 2.5);
    if (next === from) return false;
    gsap.killTweensOf(camera);
    targetZoom = next;
    onZoom?.(next);
    if (immediate) {
      camera.zoom = next;
      updateZoom();
    } else {
      gsap.to(camera, {
        zoom: next,
        duration: 0.36,
        ease: "power2.out",
        onUpdate: updateZoom,
      });
    }
    return true;
  }
  function reset() {
    gsap.killTweensOf(camera);
    [elevation, angle] = poses[id];
    targetZoom = camera.zoom = 1;
    onZoom?.(1);
    updateZoom();
  }
  function turn(dx: number, dy: number) {
    if (!model) return;
    angle += dx;
    elevation = T.MathUtils.clamp(elevation + dy, -1.53, 1.53);
    draw();
  }
  const ray = new T.Raycaster();
  function onTop(x: number, y: number) {
    if (!model) return false;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (x - rect.left)) / rect.width - 1,
        1 - (2 * (y - rect.top)) / rect.height,
      ),
      camera,
    );
    const hit = ray.intersectObject(model, true).find((h) => h.object.visible)
      ?.object.name;
    return !!hit && hit === surfaces[id];
  }
  const white = new T.MeshBasicMaterial({ color: 0xffffff });
  let original: T.Material | T.Material[];
  function light(on: boolean) {
    const top = model.getObjectByName("touch");
    if (!(top instanceof T.Mesh)) return;
    original ??= top.material;
    top.material = on ? white : original;
    if (on) [elevation, angle] = poses.pod;
    draw();
  }
  function animate(done: () => void) {
    stop();
    const tl = gsap.timeline({
      paused: true,
      onUpdate: draw,
      onComplete: () => {
        motion = null;
        done();
      },
    });
    motion = tl;
    return tl;
  }
  function reveal(reduced: boolean, done: () => void) {
    const { machine, cup, pod, contact } = model.userData;
    if (reduced) {
      done();
      return;
    }
    const tl = animate(done);
    const start = { ...cupPose, size: cupPose.size * cup.scale.x };
    const view = { angle, elevation, size };
    const { liquid } = model.userData;
    tl.fromTo(
      view,
      start,
      {
        angle,
        elevation,
        size,
        duration: 0.88,
        ease: "power3.inOut",
        onUpdate: () => {
          ({ angle, elevation, size } = view);
        },
      },
      0,
    )
      .from(
        model.position,
        {
          x: -1.25,
          y: -cup.position.y,
          z: -cup.position.z,
          duration: 0.88,
          ease: "power3.inOut",
        },
        0,
      )
      .from(liquid.position, { y: 3.18, duration: 0.56 }, 0)
      .from(machine.position, { z: -20, duration: 0.8, ease: "power3.out" }, 0)
      .from(
        machine.scale,
        { x: 0.001, y: 0.001, z: 0.001, duration: 0.72, ease: "power2.out" },
        0.1,
      )
      .from(
        [pod.scale, contact.scale],
        { x: 0.001, y: 0.001, z: 0.001, duration: 0.3, ease: "back.out(1.25)" },
        0.6,
      )
      .play();
  }
  function brew(reduced: boolean, done: () => void) {
    const tl = animate(done);
    const orbit = { angle, elevation, size };
    tl.to(orbit, {
      angle: Math.round(angle / (2 * Math.PI)) * 2 * Math.PI + 0.48,
      elevation: 0.28,
      size: 47,
      duration: 0.45,
      onUpdate: () => {
        ({ angle, elevation, size } = orbit);
      },
    });
    const sequence = gsap.timeline();
    extraction(sequence, model);
    tl.add(sequence);
    const { cup, machine } = model.userData;
    const nearest = Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;
    tl.to(
      orbit,
      {
        size: 16.4,
        elevation: 0.85,
        angle: nearest - 0.45,
        duration: 1.15,
        ease: "power3.inOut",
        onUpdate: () => {
          ({ angle, elevation, size } = orbit);
        },
      },
      "+=.18",
    )
      .to(
        model.position,
        {
          x: -1.25,
          y: -cup.position.y,
          z: -15,
          duration: 1.15,
          ease: "power3.inOut",
        },
        "<",
      )
      .to(machine.position, { z: -40, duration: 0.91, ease: "power2.in" }, "<")
      .to(
        machine.scale,
        { x: 0.001, y: 0.001, z: 0.001, duration: 0.74, ease: "power2.in" },
        "<",
      );
    if (reduced) tl.progress(1);
    else tl.play();
  }
  return { show, turn, zoom, reset, resize, onTop, light, reveal, brew, stop };
}
