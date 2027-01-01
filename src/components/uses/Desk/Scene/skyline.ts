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
  // Old Trafford sits behind the quays. Use the skyline's cool shadows
  // and keep the lettering small enough to read as part of the East Stand.
  g.save();
  g.translate(2400, 600);
  const steel = day ? "#8997a1" : "#45485e";
  const rim = day ? "#c0c7ca" : "#77748a";
  const shade = day ? "#546777" : "#232a43";
  const glass = day
    ? gradient(-50, 60, "#81949f", "#acb4b5", "#5e7180")
    : gradient(-50, 60, "#34334b", "#424057", "#20283d");

  // Stepped side stands, set back from the glazed frontage.
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    rect(93, -37, 58, 49, shade);
    rect(105, -46, 33, 9, steel);
    for (let i = 0; i < 6; i++) {
      const x = 117 + i * 6;
      const y = -45 + i * 3;
      rect(x, y, 5, 46, i % 2 ? steel : shade);
      line(x, y, x + 6, y + 3, rim, 2);
    }
    g.restore();
  }

  // A shallow pitched canopy and the fine lattice above it.
  rect(-114, -48, 228, 62, glass);
  const roof = (x: number) => -66 + 0.0006 * x * x;
  for (let x = -120; x < 120; x += 10) {
    const y = roof(x + 5);
    line(x, -49, x + 5, y, steel, 1.3);
    line(x + 5, y, x + 10, -49, shade);
    line(x, roof(x), x + 10, roof(x + 10), rim, 1.6);
    rect(x, -48, 1, 58, shade);
    if (!day && (x / 10) % 3) rect(x + 2, -15, 5, 2, "#d5aa836b");
  }
  rect(-122, -53, 244, 6, steel);
  rect(-122, -54, 244, 2, rim);
  rect(-115, -47, 230, 4, shade);
  for (const y of [-34, -23, -12, -1]) rect(-114, y, 228, 2, shade);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    // Canted corner supports and brick stair towers.
    rect(46, -42, 22, 48, day ? "#895e5d" : "#533142");
    rect(62, -42, 6, 48, "#261e343b");
    for (const y of [-31, -20, -9]) {
      rect(51, y, 9, 3, shade);
      if (!day) rect(51, y, 4, 2, "#ecb9868c");
    }
    line(119, 9, 102, -62, shade, 13);
    line(114, 9, 98, -62, steel, 8);
    line(110, 9, 94, -62, rim, 2);
    for (const x of [24, 74, 91]) line(x, -69, x, -51, steel, 1.6);
    g.restore();
  }
  rect(-49, -43, 98, 14, shade);
  g.fillStyle = day ? "#964643" : "#d5837a";
  g.font = "bold 8px Arial";
  g.textAlign = "center";
  g.fillText("MANCHESTER UNITED", 0, -33);
  // Break up the base with overlapping roofs on the near bank.
  for (const [x, w, h] of [
    [-162, 64, 16],
    [-99, 61, 10],
    [-38, 80, 18],
    [42, 53, 13],
    [94, 72, 22],
  ]) {
    rect(x, 14 - h, w, h, day ? "#647682" : "#19223a");
    rect(x, 13 - h, w, 2, steel);
    rect(x + 6, 10 - h, w / 4, 3, shade);
    if (!day) rect(x + w * 0.6, 18 - h, 8, 2, "#ebc49799");
  }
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
