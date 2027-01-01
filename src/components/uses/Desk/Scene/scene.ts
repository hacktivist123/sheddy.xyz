import { mountClock } from "./clock";
import { mug } from "../Viewer/model-parts";
import { equipment as gear, group } from "./equipment";
import { contact } from "./shadows";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { seatDistance, turnSeat, verticalFov } from "./seat";
import { bindCamera } from "./camera";

import { certificates } from "./frames";
import { skyline } from "./skyline";
import { room } from "./room";
const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

async function uploadMap(renderer: T.WebGLRenderer, map: T.Texture) {
  const image = map.image;
  if (
    !window.scheduler?.yield ||
    typeof ImageBitmap === "undefined" ||
    !(image instanceof ImageBitmap) ||
    image.width * image.height < 8_000_000 ||
    Math.max(image.width, image.height) > renderer.capabilities.maxTextureSize
  ) {
    renderer.initTexture(map);
    return;
  }

  const { width, height } = image;
  const properties = renderer.properties;
  const source = new T.Texture(image);
  const mipmaps = map.generateMipmaps;
  // ImageBitmap already has its final orientation. Copy each strip in source order.
  map.flipY = false;
  try {
    map.source.dataReady = false;
    renderer.initTexture(map);
    map.source.dataReady = true;
    for (let y = 0; y < height; y += 512) {
      if (y) await window.scheduler.yield();
      if (!image.width || renderer.getContext().isContextLost() || renderer.properties !== properties) return;
      const end = Math.min(y + 512, height);
      map.generateMipmaps = mipmaps && end === height;
      renderer.copyTextureToTexture(
        source,
        map,
        new T.Box2(new T.Vector2(0, y), new T.Vector2(width, end)),
        new T.Vector2(0, y),
      );
    }
  } finally {
    map.generateMipmaps = mipmaps;
    map.source.dataReady = true;
    source.dispose();
  }
}

async function loadWallpaper() {
  const url = "/uses/lake.webp";
  try {
    const image = await new T.ImageBitmapLoader().loadAsync(url);
    return new T.CanvasTexture(image);
  } catch {
    return new T.TextureLoader().loadAsync(url).catch(() => null);
  }
}

async function loadSky(day: boolean) {
  if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
    let worker: Worker | undefined;
    try {
      const painter = new Worker(new URL("./sky.worker.ts", import.meta.url), { type: "module" });
      worker = painter;
      const bitmap = await new Promise<ImageBitmap | null>((resolve, reject) => {
        painter.onmessage = ({ data }) => resolve(data);
        painter.onerror = reject;
        painter.postMessage(day);
      });
      if (bitmap) return bitmap;
    } catch {
      // Worker creation can fail even when the canvas API exists.
    } finally {
      worker?.terminate();
    }
  }
  await nextFrame();
  return skyline(day);
}

export async function mountScene(
  stage: HTMLElement,
  bytes: Promise<ArrayBuffer>,
  changed: (id: number) => void,
  availability: (ready: boolean) => void,
  action: (id: number, screen: boolean) => (() => void) | undefined,
) {
  const $ = (s: string) => stage.querySelector(s) as HTMLElement;
  const canvas = $("canvas") as HTMLCanvasElement,
    tag = $("[data-tag]"),
    dot = $("[data-dot]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = gsap.utils.clamp,
    V = T.Vector3,
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(verticalFov, 1, 0.01, 30);
  const seatPitch = 0.2, seatYaw = 0.02;
  const state = { wall: 1, yaw: 0.08, pitch: 0.32, zoom: 1, x: 0, y: 0, z: 0 },
    goal = { ...state };
  let selected = -1,
    hover = -1,
    frame = 0,
    compiled = false;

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
          i >= gear.length
            ? [
                "AWS Certified Cloud Practitioner",
                "Cilium Lab Champion",
                "CNCF Ambassador 2025–2027",
                "Agentics Day Europe 2027",
                "Platform Engineering Day Europe 2026",
              ][i - gear.length]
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
    if (!compiled || !stage.clientWidth || !stage.clientHeight) return;
    const W = stage.clientWidth,
      H = stage.clientHeight;
    cam.aspect = W / H;
    const distance = state.zoom,
      center = new V(state.x, state.y, state.z);
    const pan = state.wall * T.MathUtils.smoothstep(state.yaw, 0.2, 0.82);
    center.lerp(new V(-2.31, 0.5, desktop.min.z + 0.03), pan);
    cam.position
      .setFromSphericalCoords(
        distance,
        Math.PI * 0.5 - state.pitch,
        state.yaw - 0.57 * pan,
      )
      .add(center);
    if (state.wall) {
      const offset = new V()
        .setFromSphericalCoords(distance, Math.PI / 2 - seatPitch, seatYaw)
        .sub(cam.position)
        .add(center)
        .multiplyScalar(state.wall * (1 - pan));
      cam.position.add(offset);
      center.add(offset);
    }
    cam.lookAt(center);
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);

    for (const [id, disabled] of Object.entries({
      less: goal.zoom >= homeDistance * 1.15,
      more: goal.zoom <= 0.23,
    }))
      $("[data-camera=" + id + "]").setAttribute(
        "aria-disabled",
        String(disabled),
      );
  }
  function schedule() {
    if (compiled && !frame) frame = requestAnimationFrame(render);
  }
  function move(v: Partial<typeof state>) {
    stopEntrance();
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
      duration: 0.7,
      ease: "power2.out",
      onUpdate: schedule,
    });
  }
  let homeDistance = 2,
    aspect = 0;
  function framing(i: number, ratio = cam.aspect): typeof state {
    if (i <= 0)
      return {
        wall: 1,
        yaw: seatYaw,
        pitch: seatPitch,
        zoom: seatDistance(ratio),
        x: 0,
        y: 0.185,
        z: 0,
      };
    if (i >= gear.length) {
      const f = studio.frames[i - gear.length].position;
      return {
        wall: 0,
        x: f.x,
        y: f.y - 0.029,
        z: f.z,
        yaw: 0,
        pitch: 0.01,
        zoom: Math.max(0.8, 0.78 / ratio),
      };
    }
    const size = boxes[i].getSize(new V()),
      p = targets[i];
    const [, , , , yaw, pitch] = gear[i];
    const width =
      Math.abs(Math.cos(yaw)) * size.x + Math.abs(Math.sin(yaw)) * size.z;
    const zoom = clamp(
      0.23,
      homeDistance * 1.15,
      Math.max(
        (width + 0.035) / ratio,
        size.y * Math.cos(pitch) + size.z * Math.sin(pitch) + 0.04,
      ) *
        1.95 +
        0.035,
    );
    return { wall: 0, yaw, pitch, zoom, x: p.x, y: p.y, z: p.z };
  }
  function choose(i: number) {
    selected = i;
    changed(i);

    move(framing(i));
  }
  let width = 0,
    height = 0,
    scale = 0;
  function resize(draw = true) {
    if (!compiled || !stage.clientWidth || !stage.clientHeight) return;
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
    if (aspect) stopEntrance();
    const previous = aspect ? framing(selected, aspect) : null;
    aspect = cam.aspect;
    homeDistance = Math.max(2.92 / cam.aspect, 2.27) * 1.02;
    if (stage.closest("[data-flying]")) {
      render();
      return;
    }
    const next = framing(selected);
    if (previous) {
      next.zoom = clamp(
        0.23,
        homeDistance * 1.15,
        (next.zoom * goal.zoom) / previous.zoom,
      );
      next.pitch = goal.pitch;
      next.yaw = goal.yaw;
    }
    gsap.killTweensOf(state);
    Object.assign(state, next);
    Object.assign(goal, state);
    if (draw) render();
  }
  if (typeof Worker !== "undefined") MeshoptDecoder.useWorkers(2);
  const daylight = (now: Date) => now.getHours() >= 7 && now.getHours() < 19;
  const daytime = daylight(new Date());
  const glass: T.MeshStandardMaterial[] = [];
  function environment(renderer: T.WebGLRenderer) {
    const env = new RoomEnvironment(),
      pmrem = new T.PMREMGenerator(renderer);
    scene.environment?.dispose();
    scene.environment = pmrem.fromScene(env, 0.035).texture;
    scene.environmentIntensity = 0.34;
    glass.forEach((m) => (m.envMap = scene.environment));
    env.dispose();
    pmrem.dispose();
  }
  // Warm the renderer while the model and artwork are in flight.
  async function prepareLighting() {
    await nextFrame();
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    await nextFrame();
    if (!renderer.getContext().isContextLost()) environment(renderer);
    return renderer;
  }
  let lostDuringLoad = false;
  const markLost = () => { lostDuringLoad = true; };
  canvas.addEventListener("webglcontextlost", markLost);
  const lighting = prepareLighting();
  const [model, papers, lake, sky, renderer] = await Promise.all([
    bytes
      .then((data) => new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(data, "/uses/"))
      .finally(() => MeshoptDecoder.useWorkers(0)),
    certificates(),
    loadWallpaper(),
    loadSky(daytime),
    lighting,
  ]).catch(async (error) => {
    canvas.removeEventListener("webglcontextlost", markLost);
    const renderer = await lighting;
    scene.environment?.dispose();
    renderer.dispose();
    throw error;
  });
  await nextFrame();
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
  await nextFrame();
  // A restored WebGL context needs a fresh environment before the first bake.
  canvas.removeEventListener("webglcontextlost", markLost);
  function waitForRestore() {
    availability(false);
    return new Promise<void>((resolve) =>
      canvas.addEventListener("webglcontextrestored", () => resolve(), { once: true }),
    );
  }
  if (renderer.getContext().isContextLost()) {
    await waitForRestore();
    lostDuringLoad = true;
  }
  if (lostDuringLoad) environment(renderer);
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
    environment(renderer);
    bake?.();
    key.shadow.needsUpdate = true;
    resize();
    schedule();
    if (compiled) availability(true);
  });
  canvas.addEventListener("webglcontextlost", () => {
    gsap.killTweensOf(state);
    preview(-1);
    delete stage.dataset.arriving;
    flight?.kill();
    availability(false);
  });
  const studio = room(scene, desktop, papers, sky, daytime);
  let wake: number | undefined;
  function lightRoom() {
    clearTimeout(wake);
    if (document.hidden) return;
    const now = new Date(),
      day = daylight(now);
    studio.illuminate(day);
    key.intensity = day ? 1.13 : 0.94;
    scene.environmentIntensity = day ? 0.38 : 0.32;
    key.color.set(day ? 0xfff7e7 : 0xffe8e2);
    stage.dataset.time = day ? "day" : "night";
    schedule();
    const boundary = new Date(now);
    boundary.setHours(day ? 19 : now.getHours() < 7 ? 7 : 31, 0, 0, 0);
    wake = window.setTimeout(lightRoom, boundary.getTime() - now.getTime());
  }
  document.addEventListener("visibilitychange", lightRoom);
  window.addEventListener("pageshow", lightRoom);
  lightRoom();
  studio.frames.forEach((mesh, k) => {
    mesh.userData.item = gear.length + k;
    meshes.push(mesh);
  });
  const laptop = model.scene.getObjectByName("LaptopScreen") as T.Mesh;
  if (lake) {
    lake.colorSpace = T.SRGBColorSpace;
    lake.flipY = false;
    lake.anisotropy = renderer.capabilities.getMaxAnisotropy();
    // Keep the display clear of the lid without covering the raised webcam.
    laptop.translateZ(0.00045);
    laptop.updateMatrixWorld(true);
    lake.center.set(0.5, 0.5);
    lake.repeat.x = 0.326 / 0.203 / (lake.image.width / lake.image.height);
    laptop.material = new T.MeshBasicMaterial({
      map: lake,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -8,
    });
  }
  let flight: gsap.core.Timeline | undefined;
  function enter() {
    resize(false);
    selected = -1;
    changed(-1);
    preview(-1);
    delete stage.dataset.arriving;
    flight?.kill();
    gsap.killTweensOf(state);

    const end = framing(-1);
    Object.assign(goal, end);
    const blind = studio.blinds;
    blind.position.y = 1.84;
    if (reduced.matches) {
      Object.assign(state, end);
      render();
      return;
    }
    Object.assign(state, {
      ...end,
      wall: 0,
      zoom: homeDistance * 1.46,
      pitch: 0.086,
      y: 0.4,
      x: -0.19,
      yaw: -0.32,
    });
    // Paint the entrance pose before the browser can show the settled desk.
    blind.position.y = 0;
    stage.dataset.arriving = "";
    render();
    const start = { ...state };
    const path = { progress: 0 };
    const duration = 1.95;
    flight = gsap.timeline({
      onUpdate: schedule,
      onComplete: () => { flight = undefined; },
    });
    flight.to(blind.position, { y: 1.84, duration: 1.4, ease: "power2.inOut" }, 0);
    flight.to(path, {
      progress: 1,
      duration,
      ease: "power1.inOut",
      onUpdate() {
        const t = path.progress;
        const arc = Math.sin(Math.PI * t);
        const mix = T.MathUtils.lerp;
        state.wall = t;
        state.zoom = start.zoom * (end.zoom / start.zoom) ** t;
        state.x = mix(start.x, end.x, t) + 0.08 * arc;
        state.y = mix(start.y, end.y, t) + 0.03 * arc;
        state.yaw = mix(start.yaw, end.yaw, t) - 0.065 * arc;
        state.pitch = mix(start.pitch, end.pitch, t);
      },
    }, 0);
    flight.call(() => { delete stage.dataset.arriving; }, [], duration * 0.8);
  }
  function launch(host: HTMLElement, done: () => void) {
    cancel();
    delete stage.dataset.arriving;
    flight?.kill();
    gsap.killTweensOf(state);
    preview(-1);
    if (reduced.matches) {
      host.style.removeProperty("--wallpaper");
      done();
      return;
    }
    const start = { ...state },
      center = laptop.getWorldPosition(new V());
    const pan = start.wall * T.MathUtils.smoothstep(start.yaw, 0.2, 0.82);
    const target = cam.getWorldDirection(new V()).multiplyScalar(start.zoom).add(cam.position);
    start.x = target.x;
    start.y = target.y;
    start.z = target.z;
    start.yaw -= 0.57 * pan;
    start.wall = 0;
    const normal = laptop.getWorldDirection(new V());
    const yaw = Math.atan2(normal.x, normal.z),
      pitch = Math.asin(normal.y);
    const progress = { t: 0 };
    // Interpolate distance logarithmically so the display grows at a continuous rate.
    function advance() {
      const t = progress.t;
      const aim = 1 - (1 - t) ** 3;
      const mix = T.MathUtils.lerp;
      const fit = 0.5 / Math.tan((cam.fov * Math.PI) / 360);
      const endZoom = fit * Math.min(0.203, 0.326 / cam.aspect) * 0.93;
      // Give the camera clearance when coming across from a device close-up.
      const arc = Math.max(0, 1 - start.zoom) * Math.sin(Math.PI * t) ** 2;
      state.zoom = start.zoom * (endZoom / start.zoom) ** t + 0.54 * arc;
      state.wall = start.wall * (1 - aim);
      state.yaw = mix(start.yaw, yaw, aim);
      state.pitch =
        mix(start.pitch, pitch, aim) + 0.105 * Math.sin(Math.PI * t) ** 2;
      state.x = mix(start.x, center.x, aim);
      state.y = mix(start.y, center.y, aim);
      state.z = mix(start.z, center.z, aim);

      stage.style.setProperty("--shade", String(1 - aim));
      // Keep the projected wallpaper and the CSS wallpaper registered during the handoff.
      if (t > 0.94) {
        const imageHeight = (100 * 0.203 * fit) / state.zoom;
        host.style.setProperty("--wallpaper", "auto " + imageHeight + "cqh");
        host.style.setProperty(
          "--blend",
          String(T.MathUtils.smoothstep(t, 0.94, 1)),
        );
      }
      render();
    }
    flight = gsap.timeline({
      onUpdate: advance,
      onComplete: () => {
        host.style.setProperty(
          "--wallpaper",
          "auto max(" +
            100 / 0.93 +
            "cqh," +
            (100 * 0.203) / (0.326 * 0.93) +
            "cqw)",
        );
        done();
      },
    });
    flight.to(progress, { t: 1, duration: 1.85, ease: "sine.inOut" });
  }

  const led = meshes.find(
    (mesh) =>
      gear[mesh.userData.item]?.[3] === "DigitalClock" &&
      !Array.isArray(mesh.material) &&
      mesh.material.name === "Ice LED",
  );
  await nextFrame();
  if (led) mountClock(canvas, led, schedule);
  const maps = new Set<T.Texture<{ width: number; height: number }>>();
  scene.traverseVisible((mesh) => {
    if (mesh instanceof T.Mesh && mesh.material.map) maps.add(mesh.material.map);
  });
  let batchStart = performance.now();
  for (const map of maps) {
    const { width, height } = map.image;
    await uploadMap(renderer, map);
    if (width * height >= 1_500_000 || performance.now() - batchStart >= 8) {
      await (window.scheduler?.yield?.() ?? nextFrame());
      batchStart = performance.now();
    }
  }
  await renderer.compileAsync(scene, cam);
  await (window.scheduler?.yield?.() ?? nextFrame());
  if (renderer.getContext().isContextLost()) await waitForRestore();
  compiled = true;
  new ResizeObserver(() => resize()).observe(stage);
  let idle = 0;
  function showControls() {
    delete stage.dataset.quiet;
    clearTimeout(idle);
    idle = window.setTimeout(() => {
      if (selected === -1) stage.dataset.quiet = "";
    }, 4000);
  }

  const deskRoom = stage.closest(".desk-room")!;
  for (const event of [
    "pointermove",
    "pointerdown",
    "focusin",
    "keydown",
  ])
    deskRoom.addEventListener(event, showControls, { passive: true });
  showControls();
  function stopEntrance() {
    if (!stage.closest("[data-flying]") && flight) {
      delete stage.dataset.arriving;
      if (flight.isActive()) Object.assign(state, goal);
      flight.kill();
      flight = undefined;
      studio.blinds.position.y = 1.84;
      schedule();
    }
  }
  let hoverFrame = 0;
  const { cancel } = bindCamera(stage, canvas, {
    zoom(factor, immediate) {
      stopEntrance();
      const zoom = clamp(
        0.23,
        homeDistance * 1.15,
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
      stopEntrance();
      const start = immediate ? state : goal;
      const next = selected <= 0
        ? turnSeat(start, dx, dy, cam.aspect)
        : {
            yaw: clamp(-0.82, 0.82, start.yaw + dx),
            pitch: clamp(0.035, 1.1, start.pitch + dy),
          };
      if (immediate) {
        gsap.killTweensOf(state, "yaw,pitch");
        Object.assign(state, next);
        Object.assign(goal, next);
        schedule();
      } else move(next);
    },
    hover(e) {
      cancelAnimationFrame(hoverFrame);
      if (!e) return preview(-1);
      hoverFrame = requestAnimationFrame(() => {
        const hit = !flight?.isActive() && !gsap.isTweening(state) ? pick(e) : undefined;
        preview(hit?.object.userData.item ?? -1, hit?.point);
      });
    },
    hit(e) {
      const mesh = pick(e)?.object;
      if (mesh) return { id: mesh.userData.item, screen: mesh === laptop };
    },
    keyboardAction: () => selected === laptop.userData.item ? action(selected, true) : undefined,
    action,
    choose(i) {
      choose(i === selected ? -1 : i);
    },
  });
  return {
    enter,
    launch,
    stop: () => {
      delete stage.dataset.arriving;
      flight?.kill();
      cancel();
    },
    select: (id: number) => {
      cancel();
      resize();
      choose(id);
    },
  };
}
