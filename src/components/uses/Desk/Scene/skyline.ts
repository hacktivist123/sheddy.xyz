// A fictional waterfront. The view is drawn locally, without any location data.
function surface() {
  return typeof document === "undefined"
    ? new OffscreenCanvas(1, 1)
    : document.createElement("canvas");
}

export function skyline(day: boolean) {
  const c = surface();
  c.width = 4096;
  c.height = 2560;
  const g = c.getContext("2d")!;
  let seed = 117;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function gradient(y: number, h: number, ...colors: string[]) {
    const grad = g.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) =>
      grad.addColorStop(i / (colors.length - 1), color),
    );
    return grad;
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string | CanvasGradient,
  ) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function line(
    x: number,
    y: number,
    X: number,
    Y: number,
    color: string,
    w = 1,
  ) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
  }
  function halo(x: number, y: number, size: number, color: string) {
    const glow = g.createRadialGradient(x, y, 0, x, y, size);
    glow.addColorStop(0, color);
    glow.addColorStop(1, color.slice(0, 7) + "00");
    rect(x - size, y - size, 2 * size, 2 * size, glow);
  }
  rect(
    0,
    0,
    4096,
    660,
    day
      ? gradient(0, 660, "#79a7c8", "#a1c9e3", "#d3e8f4", "#fff0cd")
      : gradient(0, 660, "#202541", "#3d426e", "#344979", "#5881b8", "#f3a497"),
  );
  if (!day) halo(2700, 235, 830, "#ee5ab798");
  if (!day) halo(1910, 419, 360, "#479dff88");
  // Layer stretched noise at several scales for low, broken cloud.
  const cloud = surface();
  cloud.width = 1024;
  cloud.height = 234;
  const ctx = cloud.getContext("2d")!,
    noise = surface();
  for (let f = 0; f < 7; f++) {
    noise.width = 17 * 2 ** f;
    noise.height = 7 * 2 ** f;
    const n = noise.getContext("2d")!,
      data = n.createImageData(noise.width, noise.height);
    for (let j = 0; j < data.data.length; j += 4)
      ((data.data[j] = data.data[j + 1] = data.data[j + 2] = r() * 255),
        (data.data[j + 3] = 255));
    n.putImageData(data, 0, 0);
    ctx.globalAlpha = f === 0 ? 1 : 0.42 * 0.78 ** (f - 1);
    ctx.drawImage(noise, 0, 0, 1024, 234);
  }
  const sky = ctx.getImageData(0, 0, 1024, 234);
  for (let j = 0; j < sky.data.length; j += 4) {
    const a = sky.data[j],
      u = (j / 4) % 1024,
      t = Math.floor(j / 4096) / 234;
    const opacity = Math.min(
      1,
      Math.max(0, (a - 64) / 125 + 0.24 * Math.cos(t * 10 + u * 0.011)),
    );
    sky.data[j] = day ? 255 : 22 + 65 * t * t;
    sky.data[j + 1] = day ? 252 : 30 + 29 * t;
    sky.data[j + 2] = day ? 241 : 63 + 45 * t;
    sky.data[j + 3] = opacity * (day ? 175 : 174);
  }
  ctx.putImageData(sky, 0, 0);
  g.drawImage(cloud, 0, 0, 4096, 656);
  if (day) halo(2630, 350, 550, "#ffedc28e");
  else halo(2710, 175, 720, "#ec5fa26e");
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < 4100; ) {
      const w = 12 + r() * 62,
        h = 20 + r() * 48 + (r() < 0.14 ? r() * 105 : 0);
      const y = 612 - (x > 2140 && x < 2650 ? h * 0.33 : h);
      rect(
        x,
        y,
        w,
        649 - y,
        day
          ? ["#b0b9c3", "#899aa8", "#677683"][layer]
          : ["#3b4865", "#252f4b", "#171f36"][layer],
      );
      rect(x, y, w * 0.22, 645 - y, "#0b152d64");
      rect(x + 4, y - 4, w * 0.38, 4, day ? "#65727b" : "#172038");
      for (let j = x + 4; j < x + w - 4; j += 6)
        for (let k = y + 4; k < 622; k += 7) {
          if (r() > 0.29) continue;
          rect(
            j,
            k,
            2 + r() * 2,
            2,
            day
              ? r() > 0.4
                ? "#cfe6f6"
                : "#354a5b"
              : r() > 0.35
                ? "#ffd596b5"
                : "#b0d0ff90",
          );
        }
      x += w + r() * 18;
    }
  }
  g.save();
  g.translate(2400, 600);
  g.scale(0.97, 0.97);
  rect(-162, -53, 324, 74, "#202039");
  rect(-149, -51, 298, 40, gradient(-51, 40, "#a32841", "#54192e"));
  rect(-166, -58, 332, 7, "#161f34");
  for (let i = -156; i < 156; i += 12) {
    rect(i, -12, 7, 25, "#10182a");
    line(i, -57, i + 6, -76, "#bcbdd5", 1.6);
    line(i + 6, -76, i + 12, -57, "#747ca4", 1.5);
    rect(i, 1, 6, 3, "#ffe1a5");
  }
  line(-153, -76, 157, -76, "#c4cbe0", 2);
  for (const x of [-154, -68, 68, 154]) {
    line(x, -60, x, -103, "#c3cce1", 2);
    line(x, -103, x - 29, -58, "#7782a4", 1.5);
    line(x, -103, x + 29, -58, "#7782a4", 1.5);
    halo(x, -103, 16, "#ff425777");
    rect(x - 2, -105, 4, 3, "#ff7154");
  }
  g.shadowBlur = day ? 0 : 10;
  g.shadowColor = "#ff3021";
  g.fillStyle = "#fff0e2";
  g.font = "bold 18px Arial";
  g.textAlign = "center";
  g.fillText("MANCHESTER UNITED", 0, -24);
  g.restore();
  rect(0, 614, 4096, 46, day ? "#536365" : "#14182d");
  const lights: [number, string][] = [];
  for (let x = 0; x < 4096; x += 6 + r() * 27) {
    const y = 619 + r() * 29,
      color = r() > 0.23 ? "#ffb354" : "#c1dcff";
    if (!day) halo(x, y, 7 + r() * 24, color + "5a");
    rect(x - 1, y, 2 + r() * 4, 3, day ? "#bcc8c2" : "#fff5ce");
    lights.push([x, color]);
  }
  rect(
    0,
    660,
    4096,
    1900,
    day
      ? gradient(660, 1370, "#adc8d3", "#7e9db0", "#526d80")
      : gradient(660, 1110, "#323859", "#243255", "#171d3b", "#14152d"),
  );
  // Read from one snapshot. Drawing the canvas onto itself can force the
  // browser to copy the entire waterfront for every two-pixel ripple.
  const reflection = surface();
  reflection.width = c.width;
  reflection.height = 660;
  reflection.getContext("2d")!.drawImage(c, 0, 0);
  for (let y = 661; y < 1220; y += 2) {
    g.globalAlpha = 0.7 * Math.exp((660 - y) / 310);
    g.drawImage(
      reflection,
      0,
      1318 - y,
      4096,
      2,
      (r() - 0.5) * (12 + (y - 660) * 0.12),
      y,
      4096,
      2,
    );
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 48000; i++) {
    const x = r() * 4096,
      y = 660 + r() * 1900;
    rect(
      x,
      y,
      2 + r() * Math.min(70, (y - 580) * 0.11),
      0.7 + r() * 1.7,
      r() > 0.45 ? "#96b7ef21" : "#12152f40",
    );
  }
  if (!day)
    for (const [x, color] of lights) {
      const length = 65 + r() ** 3 * 485;
      for (let h = 0; h < length; h += 1 + r() * 6) {
        g.globalAlpha = r() * 0.72 * (1 - h / length);
        rect(
          x + (r() - 0.55) * (9 + h * 0.19),
          660 + h,
          1 + r() * (7 + h * 0.045),
          1 + r() * 2,
          color,
        );
      }
    }
  g.globalAlpha = 1;
  if (!day) halo(2720, 610, 570, "#ee33842c");
  return c;
}
