// Afterlight • parallax scenery in camera space. The four worlds share
// a brush, seeded paint textures and a single active set of cached layers.
(() => {
  "use strict";
  const { PI, sin, cos, abs, floor, min, max, pow } = Math;
  const tau = 2 * PI;
  let ctx, state, seed;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const choice = (a) => a[floor(rnd() * a.length)];
  const vary = (k) => (rnd() - 0.5) * k;
  const repeat = (count, fn) => {
    for (let i = 0; i < count; i++) fn(i);
  };
  function rect(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  }
  function gradient(y, h, ...cols) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
    return g;
  }
  function poly(col, ...p) {
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  function stroke(col, w, ...p) {
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  function dot(x, y, r, col, ry = r, a = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, ry, a, 0, tau);
    ctx.fillStyle = col;
    ctx.fill();
  }
  function wash(x, y, r, shade, ry = r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / r);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, shade);
    g.addColorStop(1, shade.slice(0, 7) + "00");
    rect(-r, -r, r * 2, r * 2, g);
    ctx.restore();
  }
  function shine(x, y, r, col) {
    poly(
      col,
      x - r * 0.82,
      y,
      x - r * 0.13,
      y - r * 0.13,
      x,
      y - r * 1.3,
      x + r * 0.13,
      y - r * 0.13,
      x + r * 0.82,
      y,
      x + r * 0.13,
      y + r * 0.13,
      x,
      y + r * 1.3,
      x - r * 0.13,
      y + r * 0.13,
    );
  }
  function cache(w, h, offset = 0) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    ctx = canvas.getContext("2d");
    ctx.translate(0, offset);
    return canvas;
  }
  function texture() {
    const a = cache(139, 139);
    const pixels = ctx.createImageData(139, 139);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const value = rnd() > 0.5 ? 0 : 255;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
      pixels.data[i + 3] = rnd() * 17;
    }
    ctx.putImageData(pixels, 0, 0);
    return ctx.createPattern(a, "repeat");
  }
  function cirrus(x, y, w, h, rim, light, body) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    let bumps = [];
    repeat(12, () =>
      bumps.push([rnd(), 0.04 + 0.18 * rnd(), rnd() * 0.75 + 0.25]),
    );
    const points = [];
    repeat(91, (i) => {
      const u = i / 90;
      let v = 0.09;
      for (const [a, r, f] of bumps)
        v = max(v, f * Math.sqrt(max(0, 1 - ((u - a) / r) ** 2)));
      points.push(u, -(v + vary(0.036)) * sin(u * PI));
    });
    const flat = Array.from({ length: 18 }, (_, i) => [
      1 - i / 17,
      (0.05 + 0.03 * sin(i)) * sin((i / 17) * PI),
    ]).flat();
    poly(gradient(-1, 1.13, rim, light, body), ...points, ...flat);
    for (let i = 0; i < points.length - 3; i += 2) {
      if (i < 30 || points[i + 3] < points[i + 1])
        poly(
          rim,
          points[i],
          points[i + 1],
          points[i + 2],
          points[i + 3],
          points[i + 2],
          points[i + 3] + 0.06 * sin(PI * points[i + 2]),
          points[i],
          points[i + 1] + 0.04 * sin(PI * points[i]),
        );
    }
    repeat(14, () => {
      let u = 0.12 + 0.76 * rnd();
      dot(u, -0.14 * rnd(), 0.03 + rnd() * 0.13, body, 0.01 + rnd() * 0.025);
    });
    ctx.restore();
  }
  function lightDisk(x, y, r, night) {
    const light = night ? "#8feeff" : "#ff9c6f";
    wash(x, y, 4.1 * r, light + "7b");
    wash(x, y, 1.8 * r, "#fff6cd8f");
    dot(
      x,
      y,
      r,
      gradient(
        y - r,
        r * 2,
        night ? "#eafff9" : "#fffde4",
        night ? "#a1ddff" : "#ffe48a",
      ),
    );
    if (night) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.clip();
      repeat(38, () =>
        dot(
          x + vary(r * 2),
          y + vary(r * 2),
          2 + rnd() ** 2 * 16,
          choice(["#8ebbe12f", "#97d1d33a", "#ffffff46"]),
        ),
      );
      ctx.restore();
    }
    for (let scale of [1.09, 1.3]) {
      ctx.beginPath();
      ctx.arc(x, y, r * scale, 0, tau);
      ctx.strokeStyle = night ? "#a6fff477" : "#fff4b58a";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }
  function ribbons() {
    // Each comb of light has a continuous folded edge with lighter broken rays.
    const a = cache(1340, 500);
    for (let band = 0; band < 3; band++) {
      for (let x = 0; x < 1340; x += 2) {
        const k = x * 0.0061 + band * 2.5;
        const v =
          155 -
          68 * cos(k) -
          41 * sin(k * 1.6) +
          21 * sin(k * 2.54) +
          51 * band;
        const len = 100 + sin(k * 8) * 19 + 54 * rnd() + 43 * sin(k * 2.1);
        const bright =
          0.46 + 0.27 * sin(k * 2.32) + 0.17 * sin(k * 8.25) + rnd() * 0.1;
        ctx.globalAlpha = bright;
        const h = band === 1 ? "#41ffbc" : band === 2 ? "#8395ff" : "#42dfff";
        rect(
          x,
          v - len,
          2,
          len * 1.18,
          gradient(
            v - len,
            len * 1.18,
            h + "00",
            h + "11",
            h + "3c",
            h + "73",
            h + "00",
          ),
        );
        if (x % 10 === 0) wash(x, v - len * 0.14, 38, h + "28", 48);
      }
    }
    ctx.globalAlpha = 1;
    return a;
  }
  function heavens(night, peach) {
    const a = cache(1250, 735, 50);
    const sky = night
      ? ["#070e34", "#122157", "#234787", "#4379a4", "#8cbcd7", "#935996"]
      : peach
        ? ["#5b75b5", "#89c9d7", "#ffceae", "#ffe7ad", "#ffb39c", "#bd6b91"]
        : ["#433c84", "#947ab3", "#ff988d", "#ffe8a2", "#ffb887", "#a56886"];
    rect(0, -55, 1250, 750, gradient(-40, 610, ...sky));
    if (night) {
      repeat(850, () => {
        const x = rnd() * 1260,
          y = 90 + sin((x - 128) * 0.006) * 85 + vary(198);
        wash(
          x,
          y,
          7 + rnd() * 45,
          choice(["#51b3fb15", "#c29cff11", "#bbaadd12", "#00458912"]),
        );
      });
    }
    repeat(night ? 1340 : 162, (i) => {
      const x = rnd() * 1250,
        y = -20 + 420 * pow(rnd(), 1.5);
      ctx.globalAlpha =
        (1 - y / 460) * (0.55 + 0.45 * rnd()) * (night ? 1 : 0.68);
      if (i % 23 === 0) {
        const r = rnd() * 4 + 1;
        wash(x, y, 13, "#cafdef77");
        shine(x, y, r * 1.18, "#ffffda");
      } else dot(x, y, 0.3 + rnd(), choice(["#d7dafc", "#87f9ff", "#fff5e0"]));
    });
    ctx.globalAlpha = 1;
    if (!night)
      repeat(42, () => {
        const x = peach ? 860 : 740,
          y = peach ? 160 : 175,
          u = vary(1400);
        poly("#fff4ac22", x, y, u + x, 570, u + x + rnd() * 120, 570);
      });
    lightDisk(
      night ? 810 : peach ? 860 : 740,
      night ? 142 : peach ? 160 : 175,
      night ? 56 : 61,
      night,
    );
    if (!night)
      repeat(13, () => {
        cirrus(
          -190 + rnd() * 1320,
          85 + rnd() * 240,
          80 + rnd() * 350,
          9 + rnd() * 39,
          "#fff3c8",
          "#ffce9c",
          "#e482865e",
        );
      });
    return a;
  }

  function fir(x, y, h, dark) {
    rect(x - h * 0.024, y - h, 0.048 * h, h, dark);
    repeat(6, (i) => {
      const w = h * (i + 1) * 0.032;
      const a = y - h * (1.04 - i * 0.125);
      poly(
        dark,
        x,
        a,
        x + w,
        a + h * 0.31,
        x,
        a + h * 0.27,
        x - w,
        a + h * 0.31,
      );
    });
  }
  function ridge(y, amp, w, shade, bright, snow) {
    let x = -130;
    while (x < 2240) {
      const width = w * (0.42 + 0.9 * rnd()),
        h = amp * (0.39 + 0.7 * rnd());
      const u = x + width * (0.25 + 0.5 * rnd()),
        v = y - h;
      poly(shade, x, y, u, v, x + width, y, x + width, 770, x, 770);
      const mid = [];
      repeat(12, (i) =>
        mid.unshift(
          u + width * (i * 0.019 + vary(0.11)),
          v + (h * (i + 1)) / 12,
        ),
      );
      poly(bright, u, v, x + width, y, ...mid);
      for (const side of [-1, 1]) {
        const span = side === -1 ? x - u : x + width - u;
        const depth = 0.1 + 0.36 * rnd();
        const cap = [u, v];
        repeat(20, (i) => {
          const f = (depth * i) / 19;
          cap.push(u + span * (f + 0.018 * rnd()), v + h * (f + 0.04 * rnd()));
        });
        if (snow) {
          cap.push(
            u + span * depth * 0.66,
            v + h * depth * 0.77,
            u + span * 0.34 * depth,
            v + h * depth * 1.24,
            u + span * 0.26 * depth,
            v + h * depth * 0.69,
            u,
            v + h * depth * 0.81,
          );
          poly(side === 1 ? snow : snow + "6b", ...cap);
        }
        repeat(7, () => {
          const f = rnd() * 0.75 + 0.12;
          const a = u + span * f,
            b = v + h * f;
          poly(
            side === 1 ? bright : shade,
            a,
            b,
            a + span * 0.18,
            b + h * 0.25,
            a + span * 0.14,
            b + h * 0.21,
          );
        });
      }
      x += width * (0.41 + 0.4 * rnd());
    }
  }
  function mountains(night, close) {
    const a = cache(close ? 1820 : 1400, 865, 100);
    if (!close) {
      ridge(
        442,
        187,
        236,
        night ? "#4662a6" : "#df8891",
        night ? "#6ba9cc" : "#ffb391",
        night ? "#c9faff" : "#fff8ce",
      );
      ridge(
        496,
        211,
        294,
        night ? "#314e87" : "#b16886",
        night ? "#4575af" : "#e5908e",
        night ? "#91dfff" : "#ffd397",
      );
      rect(
        0,
        300,
        1400,
        260,
        gradient(300, 240, "#a7eaff00", night ? "#87e3f987" : "#ffcaabb0"),
      );
      rect(0, 557, 1400, 165, night ? "#8ab7eb" : "#f49f9a");
    } else {
      ridge(
        595,
        265,
        330,
        night ? "#1a2658" : "#75446a",
        night ? "#254581" : "#b96584",
        night ? "#749ede" : "#ffab94",
      );
      const base = night ? "#1b2349" : "#593968";
      repeat(290, (i) => {
        const x = i * 6.5,
          y = 507 + 36 * sin(x * 0.011) + sin(x * 0.031) * 18;
        rect(x, y, 7, 240, base);
        fir(x, y + 7, 13 + rnd() ** 2 * 60, base);
        if (rnd() < 0.11) {
          const h = rnd() * 58 + 16;
          rect(x, y - h, 10, h, base);
          poly(base, x - 2, y - h, x + 6, y - h - 26, x + 12, y - h);
          repeat(4, (j) => rect(x + 4, y - h + 8 + j * 7, 2, 4, "#ffcb78"));
          wash(x + 5, y - h + 12, 14, "#ffae634f");
        }
      });
      rect(
        0,
        385,
        1820,
        360,
        gradient(365, 268, "#b3a7ff00", night ? "#b884d234" : "#fc9d815a"),
      );
    }
    return a;
  }
  function flowers(x, y, w, h, near) {
    const [dark, middle, rose, pink, light] = near
      ? ["#903e6e", "#c64d73", "#ee6d84", "#ffabb4", "#ffe9bf"]
      : ["#ad6e93", "#d67d96", "#ed8b9b", "#ffbca9", "#fff3ca"];
    ctx.save();
    ctx.translate(x, y);
    const trunk = near ? "#6b3754" : "#9d5262";
    const branch = (u, v, s, a, n) => {
      const dx = u + cos(a) * s,
        dy = v + sin(a) * s;
      stroke(trunk, max(1, n ** 2 * w * 0.0038), u, v, dx, dy);
      if (n > 1) {
        branch(dx, dy, s * (0.65 + rnd() * 0.12), a + vary(0.41) - 0.43, n - 1);
        branch(dx, dy, s * (0.48 + rnd() * 0.32), a + 0.54 + vary(0.41), n - 1);
      } else {
        const r = (0.068 + 0.09 * rnd()) * w;
        dot(dx, dy, r, dark, r * 0.76);
        repeat(27, () => {
          const k = rnd() * tau,
            f = rnd();
          const p = dx + r * cos(k) * f,
            b = dy + r * sin(k) * f * 0.55;
          dot(
            p,
            b,
            r * (0.12 + rnd() * 0.27),
            b < dy - r * 0.2 ? rose : middle,
          );
        });
        repeat(80, () => {
          const f = vary(2),
            p = dx + r * f,
            b = dy - r * 0.63 * (1 - f * f) + vary(r * 0.42);
          dot(
            p,
            b,
            r * (0.04 + rnd() * 0.08),
            choice([pink, pink, light, rose]),
            rnd() * r * 0.076 + 0.5,
            vary(2),
          );
        });
      }
    };
    for (const a of [-2.2, -1.47, -0.96]) branch(0, 0, h * 0.4, a, 4);
    stroke(trunk, w * 0.052, 0, 0, 0, -h * 0.19);
    repeat(9, () => {
      const dx = vary(w * 1.31),
        dy = -h * (0.1 + rnd() * 0.63);
      dot(dx, dy, 1.1 + w * 0.007, pink, 2.6, vary(3));
    });
    ctx.restore();
  }
  function island(x, y, s, big) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    let path = [-90, -3, 90, -3];
    repeat(36, (i) => {
      const v = 1 - (2 * i) / 35;
      path.push(90 * v, (1 - v * v) * (0.5 + rnd() * 0.82) * 81);
    });
    poly(big ? "#744960" : "#b47585", ...path);
    repeat(38, (i) => {
      const d = i * 5 - 91,
        h = 54 * (1 - (d / 93) ** 2);
      const shadow = choice(
        big
          ? ["#6a4761", "#8a4559", "#9e605d", "#683e5b"]
          : ["#a56479", "#974d73", "#d8827e"],
      );
      poly(shadow, d, 0, d + 9, 3, d + 4, h * rnd() + 24, d - 5, h * rnd());
      if (i % 7 === 0) {
        const down = 25 + 55 * rnd();
        stroke("#525b60", 1, d, 0, d - 4, down);
        repeat(11, (j) =>
          dot(
            d - j * 0.35,
            vary(3) + (down * j) / 11,
            2.5,
            choice(["#506255", "#cfb35f", "#788455"]),
            1,
          ),
        );
      }
    });
    dot(-2, -3, 98, "#677a64", 9);
    dot(-3, -8, 98, "#f1c36e", 6);
    repeat(78, () => {
      const u = vary(187);
      dot(
        u,
        -8 + vary(6),
        2 + rnd() * 9,
        choice(["#cabc7a", "#8b9359", "#f39f65", "#f6cf78"]),
        rnd() * 6,
      );
    });
    if (big) {
      for (let j = 0; j < 23; j++) {
        const u = -63 + rnd() * 19,
          v = 90 + rnd() * 265;
        rect(
          u,
          -6,
          0.5 + 2 * rnd(),
          v,
          gradient(0, v, "#fff2bb", "#93ecf698", "#ffe8f200"),
        );
      }
      dot(-54, -7, 12, "#ddffff", 2.6);
    }
    flowers(12, -10, 138, 114, big);
    ctx.restore();
  }
  function garden(close) {
    const a = cache(close ? 2010 : 1530, 865, 100);
    if (!close) {
      for (let i = 0; i < 38; i++)
        cirrus(
          -270 + rnd() * 1740,
          337 + rnd() * 157,
          140 + rnd() * 420,
          66 + rnd() * 83,
          "#fffddb",
          "#fda996",
          "#ce7f95",
        );
      for (const at of [
        [95, 238, 0.64],
        [495, 303, 0.37],
        [726, 226, 0.56],
        [1045, 305, 0.75],
        [1268, 179, 0.56],
        [1448, 326, 0.37],
      ])
        island(...at, false);
    } else {
      for (let i = 0; i < 17; i++)
        cirrus(
          -260 + rnd() * 2150,
          465 + rnd() * 150,
          275 + rnd() * 355,
          61 + rnd() * 117,
          "#ffe5ad",
          "#f19998",
          "#995085",
        );
      for (const at of [
        [-25, 361, 1.62],
        [380, 418, 0.89],
        [895, 346, 1.42],
        [1320, 389, 1.08],
        [1770, 328, 1.25],
      ])
        island(...at, true);
      for (let i = 0; i < 11; i++)
        cirrus(
          i * 215 - 275,
          582 + rnd() * 68,
          350 + rnd() * 345,
          90 + rnd() * 104,
          "#ffdaaa",
          "#f29097",
          "#864668",
        );
      rect(0, 378, 2010, 314, gradient(398, 219, "#f9979400", "#f29b9dbc"));
    }
    return a;
  }
  function ship(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    for (const u of [-18, -15, 15, 18]) stroke("#855065", 1, u, 21, u * 1.9, 2);
    poly("#90516d", -27, 20, 29, 20, 19, 32, -12, 32);
    rect(-15, 13, 26, 8, "#955270");
    repeat(5, (i) => rect(-11 + i * 4, 16, 2, 3, "#ffdc8d"));
    poly("#db795b", 29, 20, 23, 16, 42, 12, 34, 17);
    poly("#aa4356", -50, -5, -74, -27, -71, 12);
    dot(0, -8, 56, "#b65763", 22);
    dot(0, -13, 54, "#ffab5f", 15);
    dot(3, -16, 50, "#ffdd83", 8);
    for (const u of [-36, -18, 0, 18, 36]) {
      const h = 22 * Math.sqrt(1 - (u * u) / (56 * 56));
      stroke("#ba5260", 1.7, u, -h - 8, u - 3, -7, u, h - 8);
    }
    dot(0, -9, 9, "#c45657", 11);
    shine(0, -9, 8, "#fff6c6");
    ctx.restore();
  }

  function shard(x, y, w, h, base, bright) {
    const x1 = x + w * vary(0.98);
    poly(
      base,
      x - w,
      y,
      x + w,
      y,
      x + w * 0.58,
      y + h * 0.42,
      x1,
      y + h,
      x - w * 0.48,
      y + h * 0.61,
    );
    poly(
      bright,
      x - w * 0.48,
      y + h * 0.61,
      x - w,
      y,
      x - w * 0.14,
      y,
      x1,
      y + h,
    );
    poly(
      "#44719b39",
      x1,
      y + h,
      x + w * 0.3,
      y + h * 0.25,
      x + w,
      y,
      x + w * 0.58,
      y + h * 0.42,
    );
  }
  function cave() {
    const a = cache(1440, 804, 82);
    rect(
      0,
      -92,
      1440,
      840,
      gradient(-15, 585, "#071637", "#174561", "#39bcbc", "#2780a4", "#114064"),
    );
    repeat(70, () => {
      const x = rnd() * 1440,
        h = rnd() * 300 + 73;
      shard(x, -91, 18 + rnd() * 72, h, "#173658", "#225472");
      shard(x, 482, 14 + rnd() * 51, -60 - rnd() * 171, "#146080", "#20778c");
    });
    for (const u of [110, 465, 962, 1334]) {
      wash(u, 90, 290, "#65fff49d", 456);
      const x = u - 69;
      poly(
        gradient(0, 410, "#baffeeba", "#44bbd204"),
        x - 37,
        -90,
        x + 96,
        -90,
        x + 22,
        456,
        x - 195,
        456,
      );
      repeat(9, () => {
        const v = x + vary(115);
        poly(
          "#bffff520",
          v,
          -90,
          v + rnd() * 28,
          -90,
          v - 111,
          456,
          v - 187,
          456,
        );
      });
      for (let i = 0; i < 17; i++) {
        const u = x + rnd() * 84;
        rect(
          u,
          8,
          rnd() * 4 + 1,
          450,
          gradient(18, 412, "#aafff100", "#b1fffc44", "#aaffffc4"),
        );
      }
      wash(x, 435, 136, "#adffffd6", 31);
    }
    repeat(49, () =>
      shard(
        rnd() * 1440,
        -110,
        31 + rnd() * 51,
        98 + rnd() * 249,
        "#142f52",
        "#195173",
      ),
    );
    repeat(380, () => {
      const x = rnd() * 1440,
        y = rnd() * 428;
      dot(x, y, 0.7 + rnd(), "#aaffef73");
    });
    return a;
  }
  function rail() {
    const a = cache(1730, 868, 120);
    const h = 436;
    for (let i = 0; i < 12; i++) {
      const x = i * 155;
      ctx.fillStyle = gradient(290, 143, "#c7784a", "#8c5b4b", "#21556b");
      ctx.beginPath();
      ctx.moveTo(x, 450);
      ctx.lineTo(x, 295);
      ctx.lineTo(x + 156, 295);
      ctx.lineTo(x + 156, 449);
      ctx.lineTo(x + 140, 449);
      ctx.arc(x + 77.5, 379, 62.5, 0, PI, true);
      ctx.lineTo(x + 15, 450);
      ctx.fill();
      for (let j = 0; j < 19; j++) {
        const ang = PI + (PI * j) / 19;
        const a = ang + 0.15;
        const tone = choice(["#ba6d46", "#b16c4d", "#be7751", "#955247"]);
        poly(
          tone,
          x + 77 + 63 * cos(ang),
          379 + 63 * sin(ang),
          x + 77 + 74 * cos(ang),
          379 + 74 * sin(ang),
          x + 77 + 74 * cos(a),
          379 + 74 * sin(a),
          x + 77 + 63 * cos(a),
          379 + 63 * sin(a),
        );
      }
      for (const [v, w] of [
        [288, 37],
        [291, 44],
        [304, 40],
        [378, 39],
        [422, 38],
      ]) {
        rect(x - w / 2, v, w, 5, "#693d44");
        rect(x - w / 2, v, w, 1.5, "#ffd786");
      }
      rect(x - 10, 306, 17, 70, "#875052");
      rect(x - 6, 314, 5, 57, "#603746");
      rect(x - 6, 315, 5, 28, "#fcb559");
      rect(x - 2, 237, 4, 52, "#302c4b");
      dot(x, 233, 5, "#ffdd83", 9);
      wash(x, 233, 32, "#ffa443e3");
      rect(x - 9, 226, 18, 3, "#544157");
      rect(x - 7, 241, 14, 3, "#544157");
      ctx.strokeStyle = "#362e4d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 249);
      ctx.quadraticCurveTo(x + 75, 281, x + 155, 249);
      ctx.stroke();
      repeat(16, (j) => rect(x + j * 10, 276, 2, 14, "#343251"));
      repeat(8, () => {
        const u = x + vary(40),
          len = rnd() * 35;
        stroke("#1b6664", 1.6, u, 293, u + 2, 293 + len);
        repeat(5, (i) =>
          dot(u + vary(6), 293 + (len * i) / 5, 1.8, "#36997c", 3),
        );
      });
    }
    rect(0, 276, 1730, 2, "#453251");
    rect(0, 288, 1730, 6, "#3a3051");
    rect(0, 287, 1730, 1.5, "#ffc965");
    // Broken reflected arches below the flood line.
    for (let y = 0; y < 167; y += 2) {
      ctx.drawImage(a, 0, 120 + h - y, 1729, 2, vary(11), h + y, 1729, 2);
    }
    rect(
      0,
      436,
      1730,
      355,
      gradient(436, 159, "#34f4e4a3", "#0a6799c6", "#062041"),
    );
    repeat(730, (i) => {
      const y = 436 + 105 * pow(rnd(), 2);
      rect(
        rnd() * 1730,
        y,
        3 + rnd() * 42,
        0.35 + rnd(),
        i % 3 ? "#74ffef74" : "#0d507d55",
      );
    });
    return a;
  }
  function mushroom(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(vary(1));
    ctx.scale(s, s);
    poly("#50dbbd", -4, 2, -6, -11, -2, -23, 0, -39, 1, -39, 0, -19, 4, 0);
    wash(0, -40, 42, "#37e1eadf");
    dot(0, -40, 16, "#9dcefb", 11);
    dot(0, -38, 16, gradient(-50, 15, "#ecf8ff", "#7989f6", "#42e1ff"), 10);
    dot(0, -34, 17, "#a6ffde", 5);
    dot(0, -34, 16, "#3398c7", 3);
    repeat(10, () => dot(vary(18), -44 + vary(5), rnd() * 1.2, "#fbf7bf"));
    ctx.restore();
  }
  function cavern() {
    const a = cache(2220, 941, 264);
    for (const x of [0, 796, 1542, 2150]) {
      for (let i = 0; i < 17; i++) {
        const u = x + vary(256);
        shard(u, 665, 98, -135 - rnd() * 192, "#101f42", "#1c4161");
        shard(u, -189, 92, 215 + rnd() * 225, "#0b1839", "#193959");
      }
      for (let i = 0; i < 26; i++) {
        const u = x + vary(288),
          y = 552 - 132 * (1 - abs(u - x) / 150) + vary(23);
        poly(
          "#11264a",
          u - 8,
          y - 1,
          u + 12,
          y - 7,
          u + 34,
          y + 98,
          u - 34,
          y + 221,
        );
        mushroom(u, y, rnd() ** 2 * 1.42 + 0.39);
        poly(
          i % 3 ? "#0b1c3c" : "#152e52",
          u - 21,
          y + 9,
          u - 5,
          y - 2,
          u + 24,
          y + 2,
          u + 42,
          y + 72,
          u + 20,
          667,
          u - 32,
          680,
        );
      }
    }
    repeat(90, () => {
      const u = rnd() * 2220;
      shard(u, -272, 32 + rnd() * 93, rnd() * 272 + 142, "#0a1839", "#123154");
    });
    rect(
      0,
      -280,
      2220,
      239,
      gradient(-280, 240, "#04122e", "#091631", "#0d163300"),
    );
    return a;
  }
  function setup(land) {
    if (state)
      for (const a of state.layers) {
        a.width = a.height = 1;
      }
    seed = 213824;
    const layers = [];
    if (land === "grotto") layers.push(cave(), rail(), cavern());
    else if (land === "orchard")
      layers.push(heavens(false, true), garden(false), garden(true));
    else {
      const night = land !== "dawn";
      layers.push(heavens(night, false));
      seed = 7953;
      layers.push(mountains(night, false), mountains(night, true));
      if (night) layers.push(ribbons());
    }
    const grain = texture(),
      particles = [];
    repeat(47, () =>
      particles.push([rnd() * 1380, rnd() * 730, 1 + rnd() * 2.8, rnd() * 14]),
    );
    state = { land, layers, grain, particles };
  }
  window.drawLands = function (
    c,
    camX = 0,
    camY = 200,
    time = 0,
    land = "crown",
    still = false,
  ) {
    if (state?.land !== land) setup(land);
    ctx = c;
    ctx.save();
    const t = still ? 1.26 : time;
    const [far, mid, near, light] = state.layers;
    const x = max(0, min(3200, camX)),
      y = max(-270, min(1210, 200 - camY));
    const cave = land === "grotto",
      orchard = land === "orchard";
    c.drawImage(
      far,
      -20 - x * (cave ? 0.081 : 0.025),
      cave ? -82 + y * 0.057 : -50 + y * 0.027,
    );
    if (light) {
      c.globalAlpha = 0.92 + 0.07 * sin(t * 0.42);
      c.drawImage(
        light,
        -98 + 55 * sin(t * 0.088) - x * 0.037,
        -57 + y * 0.04 + sin(t * 0.27) * 11,
      );
      c.globalAlpha = 1;
    }
    c.drawImage(
      mid,
      -20 - x * (cave ? 0.168 : orchard ? 0.128 : 0.09),
      (cave ? -120 : -100) + y * 0.078,
    );
    if (orchard) {
      ship(
        660 - x * 0.185 + sin(t * 0.14) * 43,
        119 + y * 0.079 + 10 * sin(t * 0.39),
        0.88,
      );
      ship(
        1284 - x * 0.209 - 42 * sin(t * 0.1),
        168 + y * 0.08 + 13 * cos(t * 0.41),
        0.51,
      );
    }
    c.drawImage(
      near,
      -8 - x * (cave ? 0.329 : orchard ? 0.279 : 0.217),
      (cave ? -264 : -100) + y * (cave ? 0.166 : 0.13),
    );
    for (const [u, v, r, off] of state.particles) {
      const px =
        (((u - x * 0.24 - t * (orchard ? 25 : 4) + 20 * cos(t + off)) % 1380) +
          1380) %
        1380;
      if (px > 1096) continue;
      const py =
        ((((v +
          y * 0.22 +
          (orchard ? t * 28 : -t * 2) +
          sin(t + off) * 9 +
          730) %
          730) +
          730) %
          730) -
        42;
      if (orchard)
        dot(px, py, r, "#fff2e8b9", 0.8 + abs(cos(t + off)), t * 0.57 + off);
      else {
        ctx.globalAlpha = 0.55 + 0.45 * sin(t * 1.48 + off);
        if (cave) wash(px, py, r * 5, "#a7fff0b2");
        shine(px, py, r, "#fff1c3");
      }
    }
    ctx.globalAlpha = 1;
    rect(0, 0, 1080, 608, state.grain);
    ctx.restore();
    ctx = null;
  };
})();
