export const verticalFov = 34;

export function seatDistance(aspect: number) {
  return Math.max(2.55 / aspect, 1.67);
}

export function turnSeat(
  start: { yaw: number; pitch: number },
  dx: number,
  dy: number,
  aspect: number,
) {
  const vertical = (verticalFov * Math.PI) / 180;
  const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * aspect);
  return {
    yaw: Math.min(
      0.82,
      Math.max(-horizontal * 0.42, start.yaw + (dx * horizontal) / 2),
    ),
    pitch: Math.min(0.41, Math.max(0.035, start.pitch + (dy * vertical) / 1.2)),
  };
}
