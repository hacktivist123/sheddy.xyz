import { mountClock } from "./clock";
import { mug } from "../Viewer/model-parts";
import { equipment as gear, group } from "./equipment";
import { contact } from "./shadows";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { bindCamera } from "./camera";

export async function mountScene(
  stage: HTMLElement,
  changed: (id: number) => void,
  availability: (ready: boolean) => void,
  action: (id: number) => (() => void) | undefined,
) {
  const $ = (s: string) => stage.querySelector(s) as HTMLElement;
  const canvas = $("canvas") as HTMLCanvasElement,
    tag = $("[data-tag]"),
    dot = $("[data-dot]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = gsap.utils.clamp,
    V = T.Vector3,
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.01, 30);
  const state = { yaw: 0.08, pitch: 0.32, zoom: 1, x: 0, y: 0, z: 0 },
    goal = { ...state };
  let selected = -1,
    hover = -1,
    renderer: T.WebGLRenderer,
    frame = 0;

  const screens = new Map<number, T.Box3>();
  const boxes = gear.map(() => new T.Box3()),
    targets = gear.map(() => new V()),
    meshes: T.Mesh[] = [],
    ray = new T.Raycaster();
  function preview(i: number, p?: T.Vector3) {
    if (hover !== i) {
      hover = i;
      if (i >= 0)
        tag.textContent =
          gear[i][3] === "MacBookOpen"
            ? "Open my Mac"
            : gear[i][3] === "CoffeeMug"
              ? "Make coffee"
              : gear[i][1];
    }
    if (i < 0) {
      stage.removeAttribute("data-peek");
      return;
    }
    const q = (p || targets[i]).clone().project(cam),
      W = stage.clientWidth,
      H = stage.clientHeight;
    const x = ((1 + q.x) * W) / 2,
      y = ((1 - q.y) * H) / 2;
    stage.toggleAttribute("data-peek", x >= 0 && x <= W && y >= 0 && y <= H);
    dot.style.transform = "translate(" + (x - 5) + "px," + (y - 5) + "px)";
    tag.style.transform =
      "translate(" +
      clamp(6, W - tag.offsetWidth - 6, x - tag.offsetWidth / 2) +
      "px," +
      (y < tag.offsetHeight + 22 ? y + 16 : y - tag.offsetHeight - 16) +
      "px)";
  }
  function pick(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      cam,
    );
    return ray.intersectObjects(meshes, false)[0];
  }
  function render() {
    frame = 0;
    if (!renderer || !stage.clientWidth || !stage.clientHeight) return;
    const W = stage.clientWidth,
      H = stage.clientHeight;
    cam.aspect = W / H;
    const distance = state.zoom,
      center = new V(state.x, state.y, state.z);
    cam.position
      .setFromSphericalCoords(distance, Math.PI * 0.5 - state.pitch, state.yaw)
      .add(center);
    cam.lookAt(center);
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);

    for (const [id, disabled] of Object.entries({
      less: goal.zoom >= homeDistance,
      more: goal.zoom <= 0.23,
    }))
      $("[data-camera=" + id + "]").setAttribute(
        "aria-disabled",
        String(disabled),
      );
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function move(v: Partial<typeof state>) {
    preview(-1);
    gsap.killTweensOf(state);
    Object.assign(goal, v);
    if (reduced.matches) {
      Object.assign(state, goal);
      schedule();
      return;
    }
    gsap.to(state, {
      ...goal,
      duration: 0.36,
      ease: "power2.out",
      onUpdate: schedule,
    });
  }
  let homeDistance = 2,
    aspect = 0;
  function framing(i: number, ratio = cam.aspect): typeof state {
    const size = boxes[Math.max(i, 0)].getSize(new V()),
      p = targets[Math.max(i, 0)];
    const [, , , , yaw, pitch] = gear[Math.max(i, 0)];
    const width =
      Math.abs(Math.cos(yaw)) * size.x + Math.abs(Math.sin(yaw)) * size.z;
    const zoom =
      i <= 0
        ? homeDistance
        : clamp(
            0.23,
            homeDistance,
            Math.max(
              (width + 0.035) / ratio,
              size.y * Math.cos(pitch) + size.z * Math.sin(pitch) + 0.04,
            ) *
              1.95 +
              0.035,
          );
    return { yaw, pitch, zoom, x: p.x, y: p.y, z: p.z };
  }
  function choose(i: number) {
    selected = i;
    changed(i);

    move(framing(i));
  }
  let width = 0,
    height = 0,
    scale = 0;
  function resize() {
    if (!stage.clientWidth || !stage.clientHeight) return;
    const w = stage.clientWidth,
      h = stage.clientHeight;
    const ratio = Math.min(
      Math.max(1.5, devicePixelRatio),
      2.5,
      2560 / Math.max(w, h),
    );
    if (w === width && h === height && scale === ratio) return;
    width = w;
    height = h;
    scale = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    if (aspect && Math.abs(cam.aspect / aspect - 1) < 0.01) {
      render();
      return;
    }
    const previous = aspect ? framing(selected, aspect) : null;
    aspect = cam.aspect;
    const s = boxes[0].getSize(new V());
    homeDistance =
      Math.max((s.x * 1.86) / cam.aspect, (s.y * 0.89 + s.z * 0.35) * 1.82) +
      s.z * 0.13;
    const next = framing(selected);
    if (previous) {
      next.zoom = clamp(
        0.23,
        homeDistance,
        (next.zoom * goal.zoom) / previous.zoom,
      );
      next.pitch = goal.pitch;
      next.yaw = goal.yaw;
    }
    gsap.killTweensOf(state);
    Object.assign(state, next);
    Object.assign(goal, state);
    render();
  }
  const model = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/uses/desk.glb");
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const glass: T.MeshStandardMaterial[] = [];
  function environment() {
    const env = new RoomEnvironment(),
      pmrem = new T.PMREMGenerator(renderer);
    scene.environment?.dispose();
    scene.environment = pmrem.fromScene(env, 0.035).texture;
    scene.environmentIntensity = 0.34;
    glass.forEach((m) => (m.envMap = scene.environment));
    env.dispose();
    pmrem.dispose();
  }
  environment();
  const desktop = new T.Box3(),
    mat = new T.Box3();
  // The mug is modeled in centimetres. The tabletop is at y = 0 in metres.
  const cup = mug();
  cup.name = "CoffeeMug";
  cup.scale.setScalar(0.01);
  cup.position.set(-0.595, 0.047, 0.225);
  cup.rotation.y = -2.85;
  model.scene.add(cup);
  scene.add(model.scene);
  model.scene.updateMatrixWorld(true);
  model.scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const i = group(o);
    o.userData.item = i;
    meshes.push(o);
    o.castShadow = o.receiveShadow = true;
    if (i === 0) o.material.shadowSide = T.BackSide;
    if (/^(Samsung|BenQ|Laptop)Screen/i.test(o.name)) {
      if (i === 1 || i === 2) screens.set(i, new T.Box3().setFromObject(o));
      const map = o.material.map;
      map.colorSpace = T.SRGBColorSpace;
      map.flipY = false;
      map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      o.material = new T.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: 0.96,
        color: 0x161616,
        roughness: 0.32,
        metalness: 0,
        envMap: scene.environment,
        envMapIntensity: 0.045,
        side: T.DoubleSide,
      });
      glass.push(o.material);
    }
    if (i === 0 && o.material.name.startsWith("Porcelain"))
      desktop.expandByObject(o);
    if (i === 0 && o.material.name === "Woven charcoal") mat.expandByObject(o);
    if (i >= 0) boxes[i].expandByObject(o);
  });
  if (boxes.some((b) => b.isEmpty())) throw Error("Missing equipment group");
  for (let i = 1; i < boxes.length; i++) {
    boxes[i].getCenter(targets[i]);
  }
  const deskTop = desktop.max.y;
  boxes[0].min.y = deskTop - 0.13;
  for (let i = 1; i < boxes.length; i++) boxes[0].union(boxes[i]);
  boxes[0].getCenter(targets[0]);
  targets[0].y = 0.218;
  screens.forEach((b, i) => {
    boxes[i] = b;
    b.getCenter(targets[i]);
  });
  // Frame the microphone capsule independently of the arm, and the lamp's visible dial.
  targets[5].set(0.542, 0.031, 0.263);
  targets[18].x -= 0.018; // Aim at the left support, clear of the stand’s center gap.
  targets[6].set(-0.218, 0.29, 0.165);
  boxes[6].setFromCenterAndSize(targets[6], new V(0.19, 0.135, 0.12));
  targets[11].set(-0.11, 0.014, -0.196);
  boxes[11].setFromCenterAndSize(targets[11], new V(0.13, 0.084, 0.12));
  const bake = contact(renderer, scene, model.scene, desktop, mat);
  const key = new T.DirectionalLight(0xfff8f2, 1.04);
  key.position.set(-1.1, 2, 1.1).add(targets[0]);
  key.target.position.copy(targets[0]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -1.2,
    right: 1.2,
    top: 1.2,
    bottom: -1.2,
    near: 0.1,
    far: 5,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.00065;
  key.shadow.bias = -0.00012;
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  const rim = new T.PointLight(0xff428e, 0.13, 1.3);
  rim.position.copy(targets[0]);
  rim.position.z -= 0.36;
  rim.position.y = deskTop + 0.18;
  scene.add(
    key,
    key.target,
    rim,
    new T.HemisphereLight(0xfffaff, 0xddcbe9, 0.19),
  );
  canvas.addEventListener("webglcontextrestored", () => {
    environment();
    bake?.();
    key.shadow.needsUpdate = true;
    resize();
    schedule();
    availability(true);
  });
  canvas.addEventListener("webglcontextlost", () => {
    gsap.killTweensOf(state);
    preview(-1);
    availability(false);
  });
  const led = meshes.find(
    (mesh) =>
      gear[mesh.userData.item]?.[3] === "DigitalClock" &&
      !Array.isArray(mesh.material) &&
      mesh.material.name === "Ice LED",
  );
  if (led) mountClock(canvas, led, schedule);
  resize();
  new ResizeObserver(resize).observe(stage);
  const { cancel } = bindCamera(stage, canvas, {
    zoom(factor, immediate) {
      const zoom = clamp(
        0.23,
        homeDistance,
        (immediate ? state.zoom : goal.zoom) * factor,
      );
      if (zoom === (immediate ? state.zoom : goal.zoom)) return false;
      if (immediate) {
        gsap.killTweensOf(state, "zoom");
        state.zoom = goal.zoom = zoom;
        schedule();
      } else move({ zoom });
      return true;
    },
    rotate(dx, dy, immediate) {
      const start = immediate ? state : goal;
      const next = {
        yaw: clamp(-0.82, 0.82, start.yaw + dx),
        pitch: clamp(0.035, 1.42, start.pitch + dy),
      };
      if (immediate) {
        gsap.killTweensOf(state, "yaw,pitch");
        Object.assign(state, next);
        Object.assign(goal, next);
        schedule();
      } else move(next);
    },
    hover(e) {
      const hit = e && !gsap.isTweening(state) ? pick(e) : undefined;
      preview(hit?.object.userData.item ?? -1, hit?.point);
    },
    hit: (e) => pick(e)?.object.userData.item ?? -1,
    action,
    choose(i) {
      choose(i === selected ? -1 : i);
    },
  });
  return (id: number) => {
    cancel();
    resize();
    choose(id);
  };
}
