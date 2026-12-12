(() => {
  // Each landscape is painted once. Distant spires move a fraction as fast
  // as the roofs below. All dimensions here are in 1080 × 608 camera space.
  const tau = 2 * Math.PI,
    pi = Math.PI,
    sin = Math.sin,
    cos = Math.cos;
  const paints = [
    {
      sky: ["#8681a8", "#ea9894", "#ffc08c", "#ffe7aa", "#ffd5a2", "#f7a396"],
      glow: "#ffdb85",
      sun: "#fffbd1",
      star: "#fffad4",
      cloud: ["#d47b89", "#f69980", "#ffb584", "#ffdfa3", "#fff1b6"],
      ridge: ["#eb9584", "#c48892", "#bf7785"],
      land: ["#be7380", "#ee9982", "#a35a6b", "#ffc985", "#ffe39c", "#f7b383"],
      far: ["#915976", "#d88279", "#964b65", "#f7ab73", "#ffe993", "#ffb284"],
      near: ["#604467", "#ad626c", "#743e58", "#e4825c", "#ffe587", "#f5a07a"],
      bird: "#8b495c",
      haze: "#ffa875",
    },
    {
      sky: ["#245c8a", "#458aa3", "#76c3c2", "#ffbd94", "#ff9583", "#656ea2"],
      glow: "#ffbd89",
      sun: "#ffdfa5",
      star: "#ffecb7",
      cloud: ["#586499", "#a67597", "#e98f88", "#ffb38e", "#ffdda3"],
      ridge: ["#d68592", "#9d7299", "#727295"],
      land: ["#64688a", "#b4748a", "#765384", "#ff967a", "#ffce8e", "#f4a185"],
      far: ["#394f76", "#667895", "#574875", "#d57780", "#ffce84", "#84abba"],
      near: ["#263757", "#3c6482", "#31365e", "#aa5d73", "#ffbf6d", "#60909c"],
      bird: "#34466d",
      haze: "#f6ad90",
    },
    {
      sky: ["#151739", "#312b6a", "#5c4ca0", "#b074ae", "#e7909e", "#775aa3"],
      glow: "#93baff",
      sun: "#fff5d1",
      star: "#ffefbb",
      cloud: ["#413478", "#58458d", "#8a66b3", "#c47bb2", "#eba0bb"],
      ridge: ["#9462a1", "#725798", "#544589"],
      land: ["#4d3d71", "#865486", "#43386c", "#ae6594", "#ffbf7c", "#ba7aa7"],
      far: ["#332f61", "#584c82", "#362d5e", "#8d5a8c", "#ffd398", "#9b71ac"],
      near: ["#262243", "#3b3563", "#2d2555", "#705187", "#ffca7c", "#7e62a2"],
      bird: "#28214d",
      haze: "#db80b3",
    },
  ];
  let cache, rng, p, zone, brush;
  const rnd = () =>
    (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  function fill(x, y, w, h, col) {
    brush.fillStyle = col;
    brush.fillRect(x, y, w, h);
  }
  function dots(x, y, r, col, aspect = 1) {
    brush.beginPath();
    brush.ellipse(x, y, r, r * aspect, 0, 0, tau);
    brush.fillStyle = col;
    brush.fill();
  }
  function line(x, y, u, v, col, k = 1) {
    brush.beginPath();
    brush.moveTo(x, y);
    brush.lineTo(u, v);
    brush.strokeStyle = col;
    brush.lineWidth = k;
    brush.stroke();
  }
  function poly(col, ...points) {
    brush.beginPath();
    for (let i = 0; i < points.length; i += 2)
      brush.lineTo(points[i], points[i + 1]);
    brush.closePath();
    brush.fillStyle = col;
    brush.fill();
  }
  function rim(x, y, r, col, w = 1) {
    brush.beginPath();
    brush.arc(x, y, r, 0, tau);
    brush.lineWidth = w;
    brush.strokeStyle = col;
    brush.stroke();
  }
  function glow(x, y, r, col) {
    const g = brush.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    fill(x - r, y - r, r * 2, r * 2, g);
  }
  function ramp(y, h, ...colors) {
    const g = brush.createLinearGradient(0, y, 0, y + h);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  }
  function layer(w, h, scale = 1) {
    const a = document.createElement("canvas");
    a.width = Math.ceil(w * scale);
    a.height = Math.ceil(h * scale);
    brush = a.getContext("2d");
    brush.scale(scale, scale);
    return a;
  }
  function star(x, y, s, col) {
    poly(
      col,
      x - s * 0.8,
      y,
      x - 0.14 * s,
      y - 0.15 * s,
      x,
      y - s * 1.4,
      x + 0.14 * s,
      y - 0.15 * s,
      x + s * 0.8,
      y,
      x + 0.14 * s,
      y + 0.15 * s,
      x,
      y + s * 1.4,
      x - 0.14 * s,
      y + 0.15 * s,
    );
  }
  function heavens() {
    const a = layer(1250, 710);
    fill(0, 0, 1250, 710, ramp(28, 515, ...p.sky));
    const x = 785,
      y = 205;
    if (zone === 2) {
      for (let i = 0; i < 630; i++) {
        const px = rnd() * 1250,
          py = 80 + 140 * sin(px * 0.005) + rnd() * 120;
        glow(
          px,
          py,
          10 + rnd() * 72,
          pick(["#98aaff0e", "#d694ff0d", "#361b6613"]),
        );
      }
    }
    for (let i = 0; i < (zone === 2 ? 850 : 200); i++) {
      const u = rnd() * 1250,
        v = 320 * rnd();
      brush.globalAlpha =
        (0.3 + rnd() * 0.65) * (1 - v / 350) * (zone ? 1 : 0.52);
      if (i % 27 === 0) {
        glow(u, v, 13, p.star + "5e");
        star(u, v, 2 + rnd() * 3, p.star);
      } else dots(u, v, 0.3 + rnd() * 0.91, p.star);
    }
    brush.globalAlpha = 1;
    glow(x, y, 345, p.glow + (zone === 2 ? "58" : "b9"));
    for (let i = 0; i < 28; i++) {
      const angle = 0.55 + rnd() * 2.4,
        w = 0.005 + rnd() * 0.04;
      const r = 300 + rnd() * 300;
      poly(
        p.glow + "18",
        x,
        y,
        x + r * cos(angle),
        y + r * sin(angle),
        x + r * cos(angle + w),
        y + r * sin(angle + w),
      );
    }
    glow(x, y, 182, p.glow + "94");
    glow(x, y, 100, p.sun + "84");
    if (zone !== 2) {
      dots(x, y, 62, ramp(y - 62, 124, p.sun, "#fff1bd"));
      rim(x, y, 67, p.sun + "75", 0.8);
      rim(x, y, 78, p.sun + "3e", 1.5);
    } else {
      brush.save();
      brush.translate(x, y);
      brush.rotate(-0.45);
      brush.beginPath();
      brush.arc(0, 0, 56, -1.16, 1.16, true);
      brush.bezierCurveTo(-28, 26, -28, -26, 56 * cos(1.16), -56 * sin(1.16));
      brush.fillStyle = p.sun;
      brush.fill();
      for (let i = 0; i < 19; i++)
        star(52 + rnd() * 60, -42 + rnd() * 80, 1 + rnd() * 3, "#ffebb7c9");
      rim(0, 0, 65, p.star + "45");
      rim(0, 0, 70, p.star + "2b");
      brush.restore();
    }
    return a;
  }

  // Curving runs of paint with broken gold edges, built up from large washes.
  function cloud(x, y, w, h, alpha = 1) {
    const side = x > 775 ? -1 : 1;
    const c = p.cloud;
    const bumps = [];
    for (let i = 0; i < 16; i++)
      bumps.push([rnd() * 0.97, 0.035 + rnd() * 0.14, 0.15 + rnd() * 0.74]);
    const samples = [];
    for (let i = 0; i < 90; i++) {
      const f = i / 89;
      let rise = 0;
      for (const [u, s, a] of bumps)
        rise = Math.max(
          rise,
          a * Math.sqrt(Math.max(0, 1 - ((f - u) / s) ** 2)),
        );
      const k = Math.sin(pi * f) ** 0.75;
      samples.push([
        x + f * w,
        y - ((rise + 0.12) * k - 0.025 * rnd()) * h - f * h * 0.1,
      ]);
    }
    brush.save();
    brush.globalAlpha = alpha;
    for (let k = 0; k < 3; k++) {
      const col = k === 0 ? c[4] : k === 1 ? c[2] : c[0];
      brush.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const [u, v] = samples[i],
          lift = (0.025 * k + rnd() * 0.03 * k) * h;
        const shift = -side * k * h * 0.055;
        if (!i) brush.moveTo(u + shift, v + lift);
        else brush.lineTo(u + shift, v + lift);
      }
      brush.quadraticCurveTo(x + 0.6 * w, y + 0.11 * h, x, y);
      brush.fillStyle =
        k === 0
          ? col
          : ramp(
              y - h * 0.94,
              h * 1.04,
              col,
              c[Math.min(4, k === 1 ? 3 : 1)],
              col + "00",
            );
      brush.fill();
    }
    for (let i = 0; i < 46; i++) {
      const [u, v] = pick(samples),
        dx = rnd() * w * 0.13;
      brush.globalAlpha = alpha * (0.15 + rnd() * 0.5);
      const sy = v + (y - v) * rnd();
      poly(
        pick(c.slice(1)),
        u - dx * 0.42,
        sy + 1.4,
        u + dx,
        sy - 1,
        u + dx * 0.42,
        sy + 1.4,
      );
    }
    for (let i = 0; i < 10; i++) {
      brush.globalAlpha = alpha * (0.24 + rnd() * 0.5);
      const u = x + w * rnd(),
        v = y + h * (rnd() * 0.18 - 0.07);
      line(
        u,
        v,
        u + side * (15 + w * rnd() * 0.36),
        v - rnd() * 3,
        pick(c.slice(2)),
        0.5 + rnd() * 2,
      );
    }
    brush.restore();
  }
  function clouds() {
    const a = layer(1500, 435);
    cloud(-110, 154, 460, 68, 0.65);
    cloud(195, 188, 200, 26, 0.62);
    cloud(328, 100, 218, 14, 0.48);
    cloud(430, 153, 245, 28, 0.68);
    cloud(650, 231, 166, 10, 0.51);
    cloud(862, 165, 440, 105, 0.94);
    cloud(925, 104, 330, 84, 0.87);
    cloud(1060, 247, 390, 66, 0.68);
    cloud(351, 239, 329, 24, 0.92);
    cloud(-86, 267, 530, 54, 0.88);
    cloud(717, 272, 372, 47, 0.9);
    cloud(1320, 212, 260, 62, 0.95);
    for (let i = 0; i < 24; i++)
      cloud(
        -90 + rnd() * 1520,
        310 + rnd() * 46,
        135 + 220 * rnd(),
        15 + rnd() * 38,
        0.57,
      );
    return a;
  }

  function foothills() {
    const a = layer(1550, 690);
    for (let k = 0; k < 3; k++) {
      const col = p.ridge[k],
        base = 304 + k * 32;
      const pts = [];
      let peak = 0;
      for (let i = 0; i <= 1560; i += 5) {
        if (i % 50 === 0) peak = (rnd() - 0.5) * 23;
        const y =
          base +
          cos(i * 0.014 + k) * 26 +
          sin(i * 0.031 + k * 2) * 13 +
          11 * sin(i * 0.074) +
          peak +
          rnd() * 6;
        pts.push(i, y);
      }
      poly(
        ramp(base - 62, 157, col + "ca", col + "50"),
        0,
        680,
        ...pts,
        1560,
        680,
      );
      for (let j = 2; j < pts.length - 8; j += 2) {
        const x = pts[j],
          y = pts[j + 1];
        if (y < pts[j - 1] - 6)
          poly(p.cloud[3] + "52", x, y, x + 5, pts[j + 3], x - 15, y + 26);
      }
    }
    for (let x = 0; x < 1550; ) {
      const w = 5 + rnd() * 18,
        y = 360 + 32 * sin(x * 0.018) + 26 * cos(x * 0.009) + rnd() * 40;
      fill(x, y, w, 215, p.land[0] + "95");
      poly(
        p.land[0] + "95",
        x - 1,
        y,
        x + w * 0.62,
        y - rnd() * 18,
        x + w + 1,
        y,
      );
      if (rnd() < 0.12) {
        const h = 22 + rnd() * 69;
        fill(x, y - h, 8, h, p.land[0] + "95");
        poly(p.land[0] + "95", x - 2, y - h, x + 4, y - h - 20, x + 10, y - h);
        line(x + 4, y - h - 25, x + 4, y - h - 15, p.land[0] + "95");
      }
      x += w;
    }
    fill(
      0,
      240,
      1550,
      450,
      ramp(240, 250, p.haze + "00", p.haze + "2e", p.haze + "af"),
    );
    return a;
  }
  function bridge(x, y, n, w, a) {
    const [ink, stone, dark, , light, trim] = a;
    const r = w * 0.423;
    for (let j = 0; j < n; j++) {
      const u = x + j * w,
        v = u + w * 0.5;
      brush.beginPath();
      brush.moveTo(u, y);
      brush.lineTo(u + w, y);
      brush.lineTo(u + w, y + r + 26);
      brush.arc(v, y + r + 23, r, 0, pi, true);
      brush.lineTo(u, y + r + 26);
      brush.closePath();
      brush.fillStyle = ink;
      brush.fill();
      fill(u - 4, y + r + 22, w * 0.11, 293, ink);
      fill(u + w * 0.065, y + r + 22, w * 0.024, 293, stone);
      fill(u - 6, y + r + 21, w * 0.19, 3, stone);
      brush.beginPath();
      brush.arc(v, y + r + 22, r + 4, pi, tau);
      brush.strokeStyle = stone;
      brush.lineWidth = 3;
      brush.stroke();
      for (let i = 0; i < 19; i++) {
        const t = (pi * i) / 18;
        line(
          v + (r + 2) * cos(t),
          y + r + 22 - (r + 2) * sin(t),
          v + (r + 7) * cos(t),
          y + r + 22 - (r + 7) * sin(t),
          dark,
          1.5,
        );
      }
      fill(u + 1, y - 13, 4, 17, ink);
      dots(u + 3, y - 13, 2.4, trim);
      if (zone && j % 2 === 0) glow(u + 3, y - 13, 22, light + "95");
    }
    fill(x, y - 1, w * n + 1, 4, stone);
    fill(x, y + 4, w * n, 1.7, trim);
    for (let k = x; k < x + w * n; k += 9) fill(k, y - 9, 2, 9, ink);
    line(x, y - 8, x + w * n, y - 8, ink, 2);
  }
  function windows(x, y, n, gap, w, h, a) {
    const [ink, stone, dark, , lamp] = a;
    for (let i = 0; i < n; i++) {
      const u = x + i * gap;
      const lit = rnd() < (zone === 0 ? 0.12 : 0.41);
      const col = lit ? lamp : pick([ink, dark, "#302344b5"]);
      fill(u, y, w, h, col);
      dots(u + w * 0.5, y, w * 0.5, col);
      if (lit && zone) glow(u + w / 2, y + h / 2, w * 3.2, lamp + "66");
      if (w >= 3) {
        fill(u - 0.5, y + h, w + 1.5, 1.7, stone);
        if (w > 5) line(u, y + h * 0.37, u + w, y + h * 0.37, ink, 1);
      }
    }
  }
  function pine(x, y, h, a) {
    const w = h * 0.15;
    line(x, y, x, y - 0.8 * h, a[0], 1.8);
    for (let j = 0; j < 15; j++) {
      const t = (j + 0.5) / 15,
        r = (0.26 + 0.67 * (1 - t)) * w;
      dots(x + (rnd() - 0.5) * r, y - 0.21 * h - 0.7 * h * t, r, a[0], 1.54);
      if (j % 2)
        dots(
          x + r * 0.57,
          y - 0.22 * h - 0.7 * h * t,
          r * 0.54,
          a[1] + "6e",
          1.33,
        );
    }
  }
  function house(x, y, w, a) {
    const [ink, stone, dark, tile, , trim] = a;
    const d = w * (0.25 + rnd() * 0.21),
      f = w * 0.31;
    const roof = y - d;
    const left = x < 850;
    fill(x, y, w, 186, ink);
    const lit = left ? x + w - f : x;
    fill(lit, y, f, 186, stone);
    const a1 = left ? lit : x,
      a2 = left ? x + w : x + f,
      m = (a1 + a2) * 0.5;
    poly(stone, a1, y, m, roof, a2, y);
    const end = left ? x - 4 : x + w + 4;
    const e = left ? x + f * 0.5 : x + w - f * 0.5;
    poly(tile, end, y + 2, e, roof, m, roof, left ? a1 : a2, y + 2);
    const size = Math.floor(d / 4);
    for (let i = 1; i < size; i++) {
      const k = i / size,
        v = y - k * d;
      line(
        end + (e - end) * k,
        v,
        (left ? a1 : a2) * (1 - k) + m * k,
        v,
        dark + "74",
        1,
      );
    }
    line(e, roof, m, roof, trim, 1.65);
    if (rnd() < 0.67) {
      const chimney = x + w * 0.54;
      fill(chimney - 2, roof - 10, 5, 16, ink);
      fill(chimney - 3, roof - 12, 7, 3, stone);
    }
    line(a1 - 3, y + 2, m, roof, dark, 3);
    line(m, roof, a2 + 3, y + 2, dark, 3);
    line(end, y + 2, left ? a1 : a2, y + 2, dark, 3);
    if (w > 42) dots(m, y - d * 0.28, w * 0.035, dark);
    const count = Math.max(2, Math.floor(w / 11)),
      pitch = w / count;
    windows(
      x + pitch * 0.34,
      y + 10,
      count,
      pitch,
      pitch * 0.34,
      pitch * 0.62,
      a,
    );
    windows(
      x + pitch * 0.34,
      y + 10 + pitch * 1.75,
      count,
      pitch,
      pitch * 0.34,
      pitch * 0.6,
      a,
    );
    if (rnd() < 0.32) pine(x, y + 10, w * 0.93, a);
  }
  function spire(x, y, s, a, dome = false) {
    const [ink, stone, dark, tile, light, trim] = a;
    brush.save();
    brush.translate(x, y);
    brush.scale(s, s);
    fill(-19, 0, 38, 328, ink);
    fill(6, 0, 13, 328, stone);
    fill(15, 0, 4, 328, tile);
    fill(-19, 10, 38, 32, dark);
    windows(-14, 18, 3, 10, 6, 17, a);
    for (let i = 0; i < 4; i++) fill(-19 + i * 11, 10, 3.5, 32, stone);
    for (const off of [1, 42, 84, 129, 174]) {
      fill(-23, off, 46, 4, dark);
      fill(-22, off, 45, 1.5, trim);
      fill(-20, off + 4, 41, 2, stone);
    }
    for (let i = 0; i < 3; i++) windows(-12, 103 + i * 44, 3, 10, 4, 11, a);
    dots(0, 66, 14, dark);
    rim(0, 66, 13, trim, 1.3);
    line(0, 66, -6, 61, light, 1.7);
    line(0, 66, 3, 57, light, 1.7);
    dots(0, 66, 1.6, light);
    if (dome) {
      brush.beginPath();
      brush.arc(0, 2, 20, pi, tau);
      brush.fillStyle = tile;
      brush.fill();
      for (let i = -2; i <= 2; i++) {
        brush.beginPath();
        brush.moveTo(0, -18);
        brush.quadraticCurveTo(i * 7, -12, i * 8, 1);
        brush.strokeStyle = stone;
        brush.lineWidth = 1;
        brush.stroke();
      }
      fill(-3, -26, 6, 10, ink);
      dots(0, -27, 3, trim);
    } else {
      poly(dark, -24, 1, -12, -12, 0, -49, 6, -36, 14, -11, 24, 1);
      poly(tile, 0, -49, 6, -36, 14, -11, 24, 1, 8, 1);
      line(0, -49, 8, 0, trim, 1.4);
      dots(0, -51, 2.6, trim);
    }
    const t = dome ? -32 : -60;
    line(0, t - 6, 0, 0, ink, 1.3);
    poly(tile, 0, t - 5, 18, t - 3, 25, t - 5, 21, t + 3, 0, t + 3);
    brush.restore();
  }
  function palace(x, y, a, s) {
    const [ink, stone, dark, tile, , trim] = a;
    brush.save();
    brush.translate(x, y);
    brush.scale(s, s);
    for (let j of [-1, 1]) {
      spire(j * 78, 37, 0.65, a, true);
      seat(j * 48, 31, 21);
    }
    function seat(u, v, r) {
      fill(u - r, v, r * 2, 190, ink);
      fill(u + r * 0.54, v, r * 0.46, 190, stone);
      brush.beginPath();
      brush.arc(u, v, r, pi, tau);
      brush.fillStyle = dark;
      brush.fill();
      for (let j = 0; j < 9; j++) {
        const q = (j - 4) / 4;
        brush.beginPath();
        brush.moveTo(u, v - r);
        brush.quadraticCurveTo(u + q * r, v - r * 0.75, u + q * r, v);
        brush.strokeStyle = q >= 0 ? tile : stone;
        brush.lineWidth = 2;
        brush.stroke();
      }
      fill(u - r - 4, v, 2 * r + 8, 4, tile);
      fill(u - r - 4, v + 3, 2 * r + 8, 1.3, trim);
      windows(u - r * 0.84, v + 16, 7, r * 0.25, r * 0.147, r * 0.36, a);
      fill(u - r - 4, v + r * 0.96, 2 * r + 8, 6, dark);
      fill(u - r - 4, v + r * 0.96, 2 * r + 8, 1.5, stone);
      for (let level = 1; level <= 4; level++) {
        const h = v + r * 1.04 + level * 30;
        for (let i = -3; i <= 3; i++) {
          const x = u + i * r * 0.247;
          fill(x - 1.75, h - 15, 3.5, 11, dark);
          if (zone && (i + level * 2) % 5 === 0) {
            fill(x - 1.25, h - 14, 2.5, 8, trim);
            glow(x, h - 10, 10, trim + "54");
          }
        }
        fill(u - r, h, 2 * r, 2, dark);
        fill(u - r, h + 2, 2 * r, 1, stone);
      }
      fill(u - 4, v - r - 9, 8, 11, ink);
      line(u, v - r - 19, u, v - r, ink, 1.5);
      dots(u, v - r - 14, 3, trim);
    }
    seat(0, 0, 44);
    brush.restore();
  }

  function mill(x, y, s, a) {
    brush.save();
    brush.translate(x, y);
    brush.scale(s, s);
    const [ink, stone, dark, tile, , trim] = a;
    poly(ink, -22, -9, 22, -9, 43, 278, -43, 278);
    poly(stone, -20, -9, -6, -9, -19, 258, -41, 258);
    poly(tile, -21, -9, -17, -9, -32, 258, -41, 258);
    poly(dark, -27, -8, 0, -38, 27, -8, 26, -3, -27, -3);
    poly(tile, -27, -8, 0, -38, -11, -8);
    line(-27, -7, 26, -7, trim, 2);
    line(0, -45, 0, -35, ink, 2);
    dots(0, -45, 2.5, trim);
    for (let y = 68; y < 220; y += 58) windows(-14, y - 30, 3, 12, 6, 13, a);
    for (let j = -3; j <= 3; j++) fill(j * 10, 65, 2, 13, dark);
    for (let y of [76, 132]) {
      fill(-34, y, 68, 5, dark);
      fill(-34, y, 68, 1.7, trim);
      fill(-33, y - 10, 66, 2, stone);
      for (let x = -30; x <= 30; x += 10) fill(x, y - 10, 2, 11, ink);
    }
    brush.restore();
  }
  function turret(x, y, s, a, t) {
    brush.save();
    brush.translate(x, y);
    brush.scale(s, s);
    const [, stone, dark, tile, light, trim] = a;
    if (zone === 2) {
      brush.rotate(t * 0.036);
      for (let j = 0; j < 4; j++) {
        rim(0, 0, 45 + j * 12, j % 2 ? stone : tile, 1.5);
      }
      for (let j = 0; j < 12; j++) {
        brush.rotate(tau / 12);
        line(0, 34, 0, 82, stone, 1.2);
        dots(0, 81, 3, trim);
        if (j % 3 === 0) {
          dots(0, 66, 8, dark);
          rim(0, 66, 7, tile);
          glow(0, 66, 17, light + "a6");
          star(0, 66, 7, light);
        }
      }
      dots(0, 0, 27, dark);
      rim(0, 0, 24, tile, 2);
      glow(0, 0, 44, trim + "b8");
      star(0, 0, 20, light);
    } else {
      brush.rotate(t * 0.21 - 0.57);
      for (let i = 0; i < 4; i++) {
        brush.rotate(pi / 2);
        poly(
          zone ? p.far[1] + "d8" : "#ffd298d8",
          -4,
          -25,
          -5,
          -93,
          15,
          -89,
          13,
          -47,
        );
        for (let j = 0; j < 6; j++) {
          const u = -45 - j * 9;
          line(-4, u, 14, u, tile, 1.2);
        }
        for (let j = 0; j < 3; j++)
          line(3 + j * 5, -33 - j * 6, 3 + j * 5, -92 + j * 1.4, tile, 1);
        line(-4, -94, 15, -90, dark, 2);
        line(-4, -91, 13, -44, stone, 1.2);
        line(-4, -25, 13, -44, dark, 1.4);
        line(-5, -96, 0, 0, dark, 5);
        line(-6, -95, -2, 0, trim, 1.2);
      }
      dots(0, 0, 10, dark);
      rim(0, 0, 9, stone, 2);
      dots(0, 0, 4, trim);
    }
    brush.restore();
  }
  function middle() {
    const a = layer(1880, 790),
      v = p.far;
    bridge(0, zone === 1 ? 318 : 391, 19, 101, p.land);
    palace(524, 304, v, 0.96);
    spire(628, 332, 0.81, v);
    spire(1170, 231, 0.97, v);
    palace(1375, 318, v, 1.13);
    if (zone === 1) {
      bridge(0, 257, 13, 155, v);
      spire(804, 208, 0.84, v);
    }
    for (let u = 0; u < 1880; ) {
      const w = 22 + rnd() * 36,
        y = 393 + sin(u * 0.022) * 27 + cos(u * 0.009) * 23 + rnd() * 48;
      house(u, y, w, v);
      if (rnd() < 0.12)
        spire(u + w * 0.58, y - 99 - rnd() * 24, 0.7, v, zone !== 0);
      u += w - 2;
    }
    fill(0, 480, 1880, 310, v[0]);
    fill(
      0,
      0,
      1880,
      790,
      ramp(60, 535, p.haze + "00", p.haze + "1a", p.haze + "64", p.haze + "b2"),
    );
    return a;
  }
  function closeRoofs() {
    const a = layer(2230, 835),
      v = p.near;
    bridge(28, 428, 17, 137, v);
    for (const u of [226, 327, 932, 1064, 1431, 1951]) {
      const y = 435 + rnd() * 43;
      for (let i = -2; i <= 2; i++) pine(u + 14 * i, y, 28 + rnd() * 78, v);
      house(u - 39, y - 38, 88, v);
      house(u - 63, y - 19, 53, v);
    }
    spire(226, 298, 1.16, v);
    if (zone === 1) palace(917, 318, v, 1.08);
    if (zone === 2) palace(1460, 335, v, 1.21);
    spire(1485, 302, 1.14, v, zone === 2);
    spire(1540, 371, 0.82, v, true);
    for (const [x, y, s] of cache.mills) mill(x, y, s, v);
    for (let u = 0; u < 2230; ) {
      const w = 41 + rnd() * 66,
        y = 524 + sin(u * 0.021) * 26 + cos(u * 0.009) * 35 + rnd() * 35;
      house(u, y, w, v);
      u += w - 1;
    }
    fill(0, 631, 2230, 204, v[0]);
    fill(
      0,
      304,
      2230,
      531,
      ramp(290, 434, p.haze + "00", p.haze + "31", p.haze + "7d"),
    );
    return a;
  }
  function grain() {
    const a = layer(152, 152);
    const data = brush.createImageData(152, 152);
    for (let i = 0; i < data.data.length; i += 4) {
      const tone = rnd() < 0.54 ? 0 : 255;
      data.data[i] = tone;
      data.data[i + 1] = tone;
      data.data[i + 2] = tone;
      data.data[i + 3] = rnd() * 15;
    }
    brush.putImageData(data, 0, 0);
    return brush.createPattern(a, "repeat");
  }
  function prepare(n) {
    if (cache) for (const a of cache.layers) a.width = a.height = 1;
    p = paints[n];
    zone = n;
    rng = 23227 + n * 351;
    cache = {
      mills: [
        [696, 225, 0.93],
        [1286, 325, 0.87],
        [1749, 289, 1.06],
      ],
    };
    cache.layers = [heavens(), clouds(), foothills(), middle(), closeRoofs()];
    cache.grain = grain();
    cache.flock = Array.from({ length: 15 }, (_, i) => [
      rnd() * 160 + i * 12,
      rnd() * 44,
      rnd() * 0.5 + 0.5,
      rnd() * 8,
    ]);
  }
  function birds(x, y, t) {
    const dx = (((x + t * 31) % 1660) + 1660) % 1660;
    for (const [u, v, s, off] of cache.flock) {
      const px = 1380 - dx - u;
      if (px < -10 || px > 1090) continue;
      brush.save();
      brush.translate(px, y + v + 13 * sin(t * 0.53 + off));
      brush.scale(s, s);
      const h = 4 * sin(t * 5 + off);
      brush.fillStyle = p.bird;
      brush.beginPath();
      brush.moveTo(-9, h - 3);
      brush.quadraticCurveTo(-4, h * 0.42 - 4, 0, -1);
      brush.quadraticCurveTo(4, h * 0.42 - 4, 9, h - 4);
      brush.quadraticCurveTo(4, h * 0.42 - 1, 0, 1.6);
      brush.quadraticCurveTo(-4, h * 0.42 - 1, -9, h - 3);
      brush.fill();
      brush.restore();
    }
  }
  window.drawSky = function (
    c,
    camX = 0,
    camY = 200,
    time = 0,
    n = 0,
    still = false,
  ) {
    if (!cache || zone !== n) prepare(n);
    brush = c;
    const t = still ? 0 : time;
    const x = Math.max(-100, Math.min(3000, camX));
    const y = Math.max(-415, Math.min(1150, 200 - camY));
    c.save();
    const [sky, cloudbank, hills, city, roofs] = cache.layers;
    c.drawImage(sky, -30 - x * 0.023, -45 + y * 0.025);
    c.drawImage(
      cloudbank,
      -76 - x * 0.074 + 40 * sin(t * 0.022),
      -41 + y * 0.048,
    );
    c.drawImage(hills, -42 - x * 0.109, y * 0.064);
    c.drawImage(city, -68 - x * 0.185, y * 0.096);
    birds(578 + x * 0.24, 145 + y * 0.14, t);
    const dx = -102 - x * 0.322,
      dy = y * 0.157;
    c.drawImage(roofs, dx, dy);
    for (const [u, v, s] of cache.mills) {
      if (dx + u > -117 && dx + u < 1198)
        turret(u + dx, v + dy, s, p.near, t + u * 0.048);
    }
    fill(0, 0, 1080, 608, cache.grain);
    c.restore();
    brush = null;
  };
})();
