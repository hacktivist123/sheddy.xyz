import * as T from "three";
import { onVisibleMinute } from "../minute";

// Segments run clockwise from the top, with the middle bar last.
const digits = [
  "abcdef",
  "bc",
  "abdeg",
  "abcdg",
  "bcfg",
  "acdfg",
  "acdefg",
  "abc",
  "abcdefg",
  "abcdfg",
];
const bars = [
  [0, 19, 15, 3],
  [9, 9.5, 3, 16],
  [9, -9.5, 3, 16],
  [0, -19, 15, 3],
  [-9, -9.5, 3, 16],
  [-9, 9.5, 3, 16],
  [0, 0, 15, 3],
];

export function mountClock(
  canvas: HTMLCanvasElement,
  led: T.Mesh,
  schedule: () => void,
) {
  // Use the original emissive material and fit the segments to the clock face in mm.
  const display = new T.InstancedMesh(new T.BoxGeometry(), led.material, 30);
  display.position.set(0, -0.032, 0.021);
  display.scale.setScalar(0.001);
  led.parent!.add(display);
  led.visible = false;
  const matrix = new T.Matrix4();
  function segment(x: number, y: number, width: number, height: number) {
    matrix.makeScale(width, height, 1).setPosition(x, y, 0);
    display.setMatrixAt(display.count++, matrix);
  }

  let previous = "";
  function draw(now: Date) {
    const time =
      String(now.getHours() % 12 || 12).padStart(2) +
      String(now.getMinutes()).padStart(2, "0");
    if (time === previous) return;
    previous = time;
    display.count = 0;
    display.position.x = time[0] === " " ? -0.012 : 0;
    segment(2, 6, 3, 3);
    segment(2, -6, 3, 3);
    for (const [i, center] of [-37, -13, 17, 41].entries()) {
      if (time[i] === " ") continue;
      for (const bar of digits[Number(time[i])]) {
        const [x, y, width, height] = bars[bar.charCodeAt(0) - 97];
        segment(center + x, y, width, height);
      }
    }
    display.instanceMatrix.needsUpdate = true;
    display.computeBoundingSphere();
    schedule();
  }
  draw(new Date());
  onVisibleMinute(canvas, draw);
}
