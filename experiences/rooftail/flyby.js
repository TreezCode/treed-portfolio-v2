// Homeward flight. Short horizontal paint strips slide in front of the mountains.
(() => {
  const { sin, PI } = Math;
  const honey = "#ffe196",
    cherry = "#f67972",
    violet = "#51355e",
    plum = "#2f244b";
  let c,
    seed = 10391,
    scene;
  const r = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function strip(w, h, y) {
    const a = document.createElement("canvas");
    a.width = w;
    a.height = h;
    c = a.getContext("2d");
    c.translate(0, -y);
    return a;
  }
  function oval(col, x, y, w, h = w) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * PI);
    c.fillStyle = col;
    c.fill();
  }
  function poly(col, ...points) {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.fill();
  }
  function box(col, x, y, w, h) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function line(col, x, y, u, v) {
    c.strokeStyle = col;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function gradient(y, h, ...inks) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    inks.forEach((tone, i) => g.addColorStop(i / (inks.length - 1), tone));
    return g;
  }
  function blush(x, y, s) {
    const g = c.createRadialGradient(x, y, 1, x, y, s);
    g.addColorStop(0, "#ffbc66e0");
    g.addColorStop(1, "#ff8e4a00");
    box(g, x - s, y - s, 2 * s, 2 * s);
  }
  function cloud(x, y, w, h, edge) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const path = [-1, 0],
      tops = [];
    for (let i = 0; i < 14; i++)
      tops.push([r() * 2 - 1, 0.08 + r() * 0.48, 0.2 + r() * 0.84]);
    for (let i = 0; i < 107; i++) {
      const f = i / 53 - 1;
      const v = Math.max(
        0.02,
        ...tops.map(
          ([x, s, h]) => Math.sqrt(Math.max(0, 1 - ((f - x) / s) ** 2)) * h,
        ),
      );
      path.push(f, -(v + 0.025 * r()) * (1 - f * f));
    }
    const tint = edge ? "#764076" : "#d16b85";
    poly(
      gradient(-1, 1, "#ffd396", edge ? "#c36386" : "#ff9892", tint + "8a"),
      ...path,
    );
    for (let i = 0; i < path.length - 2; i += 2) {
      const a = path[i],
        b = path[i + 1],
        p = path[i + 2],
        q = path[i + 3];
      if (i < 96 || q < b)
        poly(
          "#ffe4baaa",
          a,
          b,
          p,
          q,
          p,
          q + 0.05 * (1 - a * a),
          a,
          b + 0.03 * (1 - a * a),
        );
    }
    for (let i = 0; i < 8; i++)
      oval(
        tint + "77",
        r() * 1.9 - 1,
        r() * 0.1 - 0.05,
        0.07 + 0.48 * r(),
        0.007 + 0.025 * r(),
      );
    c.restore();
  }
  function spire(x, y, s, near) {
    const dark = near ? plum : "#61345f",
      light = near ? "#8a445a" : "#b45b66";
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    box(dark, -17, 0, 34, 160);
    box(light, -17, 0, 9, 160);
    for (const dy of [2, 31, 77]) {
      box(violet, -22, dy, 44, 5);
      box("#fba075", -22, dy, 44, 1.5);
      for (let dx = -9; dx < 16; dx += 9) {
        box(honey, dx - 2, dy + 10, 4, 9);
        oval(honey, dx, dy + 10, 2, 3);
      }
    }
    if (r() < 0.55) {
      oval(dark, 0, -4, 18, 24);
      oval(light, -6, -9, 9, 15);
      line(honey, 0, -26, -4, -4);
    } else {
      poly(dark, -25, 2, -10, -12, 1, -51, 13, -10, 24, 2);
      poly("#e46b57", -25, 2, -10, -12, 1, -51, 0, -16, -6, 2);
      line(honey, -10, -12, 1, -51);
    }
    box(violet, -25, -2, 50, 6);
    box(honey, -24, -2, 48, 1.1);
    line(dark, 1, -5, 1, -64);
    oval(honey, 1, -63, 2);
    poly("#ce4d4d", 2, -60, 23, -55, 17, -50, 20, -45, 2, -49);
    c.restore();
  }
  function island(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    poly("#693959", -77, 0, 87, 0, 61, 33, 7, 99, -46, 63);
    for (let i = -75; i < 70; i += 7) {
      const h = 90 * (1 - (i / 80) ** 2);
      poly(
        r() < 0.5 ? "#443065" : "#813959",
        i,
        0,
        i + 17,
        0,
        i + 11,
        h * (0.6 + 0.64 * r()),
      );
      if (r() < 0.38) {
        line("#60e0ed80", i, 3, i, 139 * r());
        box(gradient(0, 120, "#fffbdc", "#81b8e500"), i, 0, 4.5, 120);
      }
    }
    oval("#805163", 0, -4, 88, 12);
    oval("#eca96c", -3, -10, 85, 6);
    for (let i = 0; i < 5; i++) {
      const u = r() * 131 - 70,
        h = r() * 36 + 26;
      poly(plum, u - 3, -9, u + 3, -9, u + 3, -h, u - 4, -h - 10);
      for (let j = 0; j < 25; j++) {
        const v = r() * 20;
        oval(
          v < 9 ? cherry : "#af4c76",
          u + r() * 42 - 23,
          -h - 22 + v,
          3 + r() * 9,
          4 + r() * 8,
        );
      }
      for (let j = 0; j < 32; j++)
        oval(
          "#ffcf9f",
          u + r() * 43 - 24,
          -h - 22 + (r() - 0.4) * 11,
          0.5 + r() * 2,
          1 + r() * 1.7,
        );
    }
    if (x > 530) {
      c.save();
      c.beginPath();
      c.rect(-10, -150, 80, 140);
      c.clip();
      spire(20, -52, 0.66, false);
      c.restore();
    }
    c.restore();
  }
  function village(x0, x1, near) {
    let x = x0;
    const dark = near ? plum : "#764665",
      tone = near ? "#88405a" : "#b66770";
    while (x < x1) {
      const y = (near ? 570 : 536) + sin(x * 0.013) * 16 + r() * 40,
        w = 30 + r() * 71;
      if (r() < 0.24)
        spire(x + w, Math.max(461, y - r() * 69 - 9), 0.39 + r() * 0.6, near);
      box(dark, x, y, w + 2, 160);
      box(tone, x, y, w * 0.19, 121);
      poly(
        "#5f3152",
        x - 5,
        y,
        x + w * 0.35,
        y - w * 0.42,
        x + w * 0.89,
        y - w * 0.3,
        x + w + 8,
        y,
      );
      poly(
        near ? "#c75354" : "#dd7364",
        x - 5,
        y,
        x + w * 0.35,
        y - w * 0.42,
        x + w * 0.1,
        y,
      );
      line("#ffa365", x - 5, y, x + w * 0.35, y - w * 0.42);
      box("#653151", x - 4, y - 3, w + 8, 7);
      box("#de815c", x - 4, y, w + 8, 1.5);
      for (let j = 11; j < w - 5; j += 10) {
        for (let v = y + 11; v < 614; v += 17)
          if (r() < 0.51) box(honey, x + j, v, 4, 8);
      }
      x += w;
    }
  }
  function aerostat(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    box(violet, -9, 36, 18, 11);
    for (const side of [-1, 1]) line(violet, side * 8, 36, side * 21, 8);
    oval("#884069", 0, -6, 29, 34);
    oval("#ffc974", -3, -9, 24, 31);
    oval("#e76358", -2, -9, 15, 31);
    oval("#ffdc8d", 0, -9, 5, 31);
    line(violet, -27, 6, 27, 6);
    box(violet, -11, 23, 22, 5);
    oval(violet, 0, -41, 4, 2);
    box(cherry, -9, 36, 18, 3);
    oval(honey, 0, 31, 2, 4);
    blush(0, 31, 11);
    c.restore();
  }
  function paint() {
    const haze = strip(3380, 235, 380);
    for (let i = -50; i < 3600; i += 64)
      cloud(i, 535 + 73 * r(), 130 + r() * 183, 56 + r() * 61, false);
    village(1900, 3480, false);
    const banks = strip(5310, 226, 385);
    for (const p of [
      [135, 553, 0.77],
      [840, 523, 0.91],
      [1334, 564, 1.09],
      [2162, 563, 0.72],
      [2769, 526, 1],
      [3410, 546, 0.93],
      [3941, 566, 0.95],
    ])
      island(...p);
    for (let i = 0; i < 4220; i += 243)
      cloud(i, 607 + r() * 29, 120 + r() * 283, 39 + r() * 57, true);
    village(3620, 5400, true);
    spire(4610, 485, 0.98, true);
    spire(4907, 487, 1.1, true);
    const rail = strip(2390, 202, 410);
    village(140, 2550, true);
    for (let x = 294; x < 2490; x += 247) {
      const h = 507 + sin(x) * 19;
      box(plum, x, h, 3, 111);
      oval(honey, x + 1, h - 3, 4);
      blush(x + 1, h - 3, 12);
      let prev = h;
      for (let i = 1; i <= 22; i++) {
        const f = i / 22,
          y =
            507 +
            sin(x) * (1 - f) * 19 +
            sin(x + 247) * f * 19 +
            26 * sin(f * PI);
        line(plum, x + (247 * (i - 1)) / 22, prev, x + 247 * f, y);
        if (i % 4 === 2) {
          box(plum, x + 247 * f - 6, y, 12, 3);
          oval("#df5341", x + 247 * f, y + 9, 6, 9);
          oval(honey, x + 247 * f, y + 10, 3, 7);
          blush(x + 247 * f, y + 8, 20);
        }
        prev = y;
      }
    }
    const ceiling = strip(4770, 136, 0);
    for (let i = 0; i < 5200; i += 323)
      cloud(i, 41 + r() * 61, 90 + r() * 174, 11 + r() * 45, false);
    return { haze, banks, ceiling, rail };
  }
  window.drawFlyby = (context, distance, t, still) => {
    if (!scene) scene = paint();
    const d = Math.max(0, Math.min(9020, distance));
    c = context;
    c.save();
    if (still) t = 0;
    c.drawImage(scene.haze, -0.244 * d, 380);
    c.drawImage(scene.banks, -0.456 * d, 385);
    for (const [x, h, s] of [
      [942, 120, 0.64],
      [1764, 88, 0.9],
      [2711, 115, 0.55],
      [3215, 98, 0.89],
      [4004, 94, 0.74],
      [4590, 120, 0.41],
      [4922, 90, 0.79],
    ]) {
      const u = x - d * 0.51;
      if (u > -50 && u < 1130) aerostat(u, h + 13 * sin(t * 1.85 + x), s);
    }
    c.save();
    c.globalAlpha *= 0.56;
    c.drawImage(scene.ceiling, -0.398 * d, 0);
    c.restore();
    if (d > 6990) c.drawImage(scene.rail, 1080 - (d - 6990) * 0.62, 410);
    for (let i = 0; i < 23; i++) {
      const x = ((((137 * i - d * 0.89) % 1170) + 1170) % 1170) - 42,
        y = (i % 2 === 0 ? 550 : 58) + 53 * sin(i * 33 + t * 0.79);
      oval("#ffd7b799", x, y, 2 + 4 * (1 + sin(i * 32 + t * 1.4)), 1.2);
    }
    c.restore();
    c = null;
  };
})();
