// Rooftail • a travelling city's painted masonry, roof tiles and clothwork.
// The silhouette and first gold edge coincide with the collision surface.
// A zone retains its own painted canvases. Only glints and cloth move each frame.
(() => {
  const TAU = Math.PI * 2;
  const cache = new Map();
  let district = -1;
  const palettes = [
    {
      top: "#fff2ad",
      rim: "#ffc574",
      side: "#cf7245",
      dark: "#512c39",
      tiles: ["#9e3b36", "#bb4736", "#d55e39", "#e57943", "#f78d4f"],
      wall: ["#202338", "#45344a", "#24334b", "#142235", "#11182a"],
      bevel: "#805152",
      mortar: "#121c33",
      arch: "#674450",
      sill: "#9c5b50",
      cloth: "#ae382f",
      leaf: ["#173d48", "#235557", "#337164", "#6d9662", "#f0b957"],
      glass: ["#f19b40", "#d96036", "#682840"],
      embers: "#ff9033",
    },
    {
      top: "#ffe8a2",
      rim: "#f6a557",
      side: "#9a5650",
      dark: "#3f2c42",
      tiles: ["#155364", "#176976", "#24868a", "#39a4a2", "#85c7b7"],
      wall: ["#112138", "#224259", "#193247", "#152038", "#10172d"],
      bevel: "#4c686e",
      mortar: "#0c142a",
      arch: "#355569",
      sill: "#698083",
      cloth: "#0e7185",
      leaf: ["#152844", "#205264", "#29767d", "#40a094", "#a1cca5"],
      glass: ["#eda54d", "#d45c3b", "#572a45"],
      embers: "#ff9530",
    },
    {
      top: "#fff2b3",
      rim: "#efad69",
      side: "#886274",
      dark: "#342644",
      tiles: ["#463478", "#54428f", "#695ba3", "#8e75c4", "#aa96d6"],
      wall: ["#271e45", "#3a2f58", "#242445", "#191a3b", "#12142f"],
      bevel: "#675278",
      mortar: "#15112b",
      arch: "#514365",
      sill: "#79618b",
      cloth: "#734797",
      leaf: ["#162044", "#29365a", "#455083", "#8171a3", "#edaf94"],
      glass: ["#78daef", "#336ac0", "#232e72"],
      embers: "#6aceff",
    },
  ];
  function paint(block, zone) {
    const { w, h, kind, id } = block;
    const P = palettes[zone] || palettes[0];
    const canvas = document.createElement("canvas");
    const ratio = w * h > 250000 ? 1 : w * h > 60000 ? 1.5 : 2;
    const extra =
      kind === "lift" ? 45 : kind === "ledge" ? 27 : kind === "spring" ? 12 : 0;
    const margin = kind === "tower" ? 0 : 5;
    const width = w + 2 * margin,
      height = h + extra + margin;
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    const c = canvas.getContext("2d");
    c.scale(canvas.width / width, canvas.height / height);
    c.translate(margin, margin);
    c.lineJoin = "round";
    let seed =
      (15973 + Math.imul(id, 8291) + zone * 5669 + Math.round(w * 5)) >>> 0;
    const rnd = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const lights = [];
    const dark = "#11182b",
      copper = "#ba7848";
    function rect(x, y, a, b, col) {
      c.fillStyle = col;
      c.fillRect(x, y, a, b);
    }
    function round(x, y, a, b, r, col) {
      c.beginPath();
      c.roundRect(x, y, a, b, r);
      c.fillStyle = col;
      c.fill();
    }
    function dot(x, y, r, col) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fillStyle = col;
      c.fill();
    }
    function line(x, y, X, Y, col, t = 1) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(X, Y);
      c.strokeStyle = col;
      c.lineWidth = t;
      c.stroke();
    }
    function poly(col, ...points) {
      c.beginPath();
      c.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2)
        c.lineTo(points[i], points[i + 1]);
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
    function gradient(x, y, X, Y, ...stops) {
      const g = c.createLinearGradient(x, y, X, Y);
      stops.forEach((color, i) =>
        g.addColorStop(i / (stops.length - 1), color),
      );
      return g;
    }
    function glow(x, y, r, col) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col.slice(0, 7) + "00");
      rect(x - r, y - r, r * 2, r * 2, g);
    }
    function diamond(x, y, a, b, col) {
      poly(col, x - a, y, x, y - b, x + a, y, x, y + b);
    }
    function leaf(x, y, length, a, tone) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(length, length);
      poly(tone, 0, 0, -0.07, -0.27, 0.54, -0.42, 1, 0, 0.51, 0.18, 0.21, 0.13);
      poly("#060f2640", 0, 0, 1, 0, 0.51, 0.18, 0.21, 0.13);
      c.restore();
    }
    function vine(x, y, len, dir) {
      let end = x;
      for (let i = 0; i < len; i += 4) {
        const xx = end + dir * (rnd() - 0.39) * 7,
          yy = y + i;
        line(end, yy, xx, yy + 5, P.leaf[1], 1.4);
        end = xx;
        const k = 0.48 + 0.65 * (1 - i / len),
          a = rnd() * 0.86;
        leaf(xx, yy, (rnd() * 7 + 6) * k, a, P.leaf[1 + Math.floor(rnd() * 3)]);
        leaf(
          xx,
          yy,
          (rnd() * 6 + 6) * k,
          Math.PI - a * 0.9,
          P.leaf[Math.floor(rnd() * 3)],
        );
        if (rnd() < 0.18) dot(xx + 2, yy, 1.3, P.leaf[4]);
      }
    }
    function lantern(x, y) {
      rect(x - 1, y - 16, 2, 21, copper);
      diamond(x, y - 6, 6, 4, P.rim);
      round(x - 6, y - 5, 12, 15, 5, "#63253b");
      round(x - 5, y - 4, 10, 13, 4, "#fc6f26");
      round(x - 3, y - 4, 6, 12, 2, "#ffd869");
      rect(x - 4, y - 2, 2, 7, "#fff5bd");
      rect(x - 5, y + 8, 10, 2, P.dark);
      rect(x - 4, y + 10, 8, 1, P.rim);
      line(x, y + 11, x, y + 16, copper, 1.5);
      diamond(x, y + 15, 1.9, 4, P.rim);
      glow(x, y + 2, 28, "#ff7b164d");
      if (lights.length < 8) lights.push([x, y + 2]);
    }
    function masonry() {
      rect(0, 0, w, h, gradient(0, 25, 0, Math.min(h, 390), ...P.wall));
      const sw = 28 + rnd() * 14,
        sh = 12 + rnd() * 7;
      for (let i = 0; i <= h / sh; i++) {
        for (let j = -1; j <= w / sw; j++) {
          const x = (j + (i % 2) * 0.5) * sw,
            y = i * sh,
            lit = rnd();
          if (lit < 0.28) continue;
          round(
            x + 1,
            y + 1,
            sw - 1.7,
            sh - 1.9,
            1 + rnd() * 2,
            lit > 0.63 ? "#fff0eb0b" : "#030b211d",
          );
          if (rnd() < 0.33)
            line(x + 2, y + 1, x + sw * rnd(), y + 0.8, "#f8dec528", 0.8);
          if (rnd() < 0.27)
            line(
              x + sw * 0.66,
              y + sh - 2,
              x + sw - 1,
              y + sh - 2,
              "#060b1a48",
              1.6,
            );
        }
      }
      for (let i = 0; i < Math.min(2400, (w * h) / 87); i++) {
        rect(
          rnd() * w,
          rnd() * h,
          rnd() * 2 + 0.4,
          rnd() * 0.9 + 0.4,
          rnd() < 0.5 ? "#fff6b622" : "#0a0b2160",
        );
      }
      for (let y = 109; y < h; y += 147) {
        rect(0, y, w, 5, "#07102a48");
        rect(0, y, w, 1, "#ffd3991c");
        for (let x = 13; x + 7 < w; x += 40) {
          rect(x, y + 5, 5, 3, "#080c1e7d");
        }
      }
    }
    function edge(right) {
      c.save();
      if (right) {
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      const r = right ? P.rim : P.bevel;
      rect(0, 0, 21, h, gradient(0, 0, 21, 0, "#090d24a1", "#0f132d00"));
      rect(0, 0, 3, h, r);
      for (let y = 27, i = 0; y < h; y += 18, i++) {
        const a = i % 2 ? 9 : 14;
        rect(0, y, a, 17, P.mortar);
        rect(0.4, y + 0.6, a - 1.4, 15.7, P.bevel);
        rect(1, y + 2, a - 2, 14, "#1719367b");
        rect(0, y + 1, 2, 15, r);
        rect(0, y + 1, a - 1, 1.2, right ? "#ffe6ab85" : "#f4bb9855");
        if (!(i % 5)) {
          rect(0, y + 4, 6, 9, P.dark);
          diamond(3, y + 8, 2.2, 3.5, P.rim);
        }
      }
      c.restore();
    }
    function arch(s, base, t, col) {
      c.beginPath();
      c.moveTo(-s, base);
      c.lineTo(-s, t);
      c.bezierCurveTo(
        -s,
        t - s * 0.67,
        -s * 0.47,
        t - s * 1.02,
        0,
        t - s * 1.25,
      );
      c.bezierCurveTo(s * 0.47, t - s * 1.02, s, t - s * 0.67, s, t);
      c.lineTo(s, base);
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
    function windowBay(cx, top, r, lit, awning) {
      c.save();
      c.translate(cx, top);
      const height = r * 2.15;
      if (lit) glow(0, r * 0.46, r * 2.7, P.embers + "42");
      arch(r + 6, height + 2, 0, P.mortar);
      arch(r + 5, height, 0, P.arch);
      arch(r + 3, height, 0, dark);
      arch(
        r,
        height - 1,
        0,
        lit
          ? gradient(0, -r * 1.3, 0, height, ...P.glass.slice().reverse())
          : gradient(0, -r, 0, height, "#15122c", "#0b172f", "#254161"),
      );
      if (lit) {
        rect(-r + 2, 0, r * 0.36, height - 1, "#fff7be2b");
        rect(-r + 3, height * 0.3, 1, height * 0.7 - 2, "#fff7be7c");
        glow(0, height * 0.74, r * 1.4, P.embers + "32");
      }
      for (let k = 0; k < 2; k++) {
        const i = k ? 1 : -1;
        rect(i * (r + 3) - 1.6, -0.6, 3.2, height, P.sill);
        rect(i * (r + 3) - 4, -1.3, 8, 3, P.arch);
        rect(i * (r + 3) - 4, -1.3, 8, 0.9, P.rim);
        line(0, -r * 0.12, i * r * 0.78, -r * 0.59, dark, 1.8);
        line(0, -r * 0.12, i * r * 0.91, r * 0.62, dark, 1.8);
      }
      rect(-r, 0.55 * r, 2 * r, 2.1, dark);
      rect(-r, 1.4 * r, 2 * r, 1.6, dark);
      rect(-1.3, -1.2 * r, 2.6, 3.4 * r, dark);
      diamond(0, r * 0.08, 4, 6, dark);
      diamond(0, r * 0.08, 2, 3, lit ? P.top : P.bevel);
      diamond(0, -r * 1.58, 3, 5, P.sill);
      rect(-r - 8, height - 1, 2 * r + 16, 6, dark);
      rect(-r - 8, height - 2, 2 * r + 16, 2, P.sill);
      rect(-r - 7, height - 2, 2 * r + 14, 0.8, lit ? P.rim : "#ffd69569");
      if (awning) {
        c.translate(0, r * 0.3);
        const extent = r + 9,
          n = 7;
        for (let i = 0; i < n; i++) {
          const x = -extent + (2 * extent * i) / n,
            dx = (extent * 2) / n;
          const cloth = i % 2 ? P.cloth : "#cd9368";
          poly(cloth, x * 0.86, 0, (x + dx) * 0.86, 0, x + dx, 9, x, 9);
          round(x, 8, dx + 0.13, 5, 2.7, cloth);
        }
        rect(-extent, 8, extent * 2, 1.6, "#ffe69d92");
        rect(-extent, 9, extent * 2, 5, "#180d2a40");
      }
      c.restore();
    }
    function waterway(sw) {
      const r = sw * 0.38;
      arch(sw * 0.44, 85, 14, P.arch);
      arch(r, 85, 14, gradient(0, 0, 0, 85, "#0e1328", "#184056", "#142d46"));
      // A pale ribbon of water breaks into scattered glints in each arcade.
      const left = (rnd() - 0.5) * r * 0.94;
      c.save();
      c.clip();
      rect(
        -r,
        54,
        r * 2,
        32,
        gradient(0, 54, 0, 86, "#287685", "#204662", "#10304b"),
      );
      for (let j = 0; j < 12; j++) {
        const xx = left + (rnd() - 0.5) * 13;
        const g = gradient(
          xx,
          3,
          xx,
          56,
          "#28446400",
          "#5daac633",
          "#9ce8eb52",
        );
        rect(xx, 3, 1 + rnd() * 2.7, 53, g);
      }
      glow(left, 56, 20, "#7edee666");
      for (let j = 0; j < 22; j++) {
        const px = left + (rnd() - 0.5) * 21;
        dot(px, 53 + rnd() * 4, rnd() * 1.8, "#9edadf77");
        dot(px, 52 - rnd() * 6, rnd() * 0.8, "#b2e3e9aa");
      }
      for (let j = 0; j < 43; j++) {
        const xx = (rnd() * 2 - 1) * r;
        rect(
          xx,
          54 + 30 * rnd(),
          2 + rnd() * 10,
          0.5 + rnd() * 0.75,
          rnd() < 0.5 ? "#9beaf240" : "#102844a3",
        );
      }
      c.restore();
      for (let s of [-1, 1]) {
        const p = s * (r + 2) - 4;
        rect(p, 13, 8, 60, "#18334c");
        rect(p, 13, 2.5, 60, P.bevel);
        rect(p - 1, 12, 10, 4, P.bevel);
        rect(p - 1, 12, 10, 0.8, P.rim);
        rect(p - 1, 71, 10, 14, P.arch);
        rect(p - 1, 70, 10, 2, P.bevel);
      }
      rect(-r - 4, 85, r * 2 + 8, 4, P.mortar);
      rect(-r - 4, 85, r * 2 + 8, 1.5, P.sill);
      diamond(0, 1 - sw * 0.42, 4, 7, P.rim);
      diamond(0, 1 - sw * 0.42, 2, 4, P.dark);
    }
    function rose(r) {
      dot(0, 0, r + 4, P.mortar);
      dot(0, 0, r + 3, P.sill);
      dot(0, 0, r + 1, P.mortar);
      for (let j = 0; j < 16; j++) {
        c.rotate(TAU / 16);
        dot(0, -r - 2, 1, P.rim);
        if (j % 2) continue;
        c.beginPath();
        c.moveTo(0, -4);
        c.bezierCurveTo(
          -r * 0.24,
          -r * 0.36,
          -r * 0.33,
          -r * 0.67,
          0,
          -r * 0.96,
        );
        c.bezierCurveTo(r * 0.33, -r * 0.67, r * 0.24, -r * 0.36, 0, -4);
        c.closePath();
        c.fillStyle = gradient(
          0,
          -r,
          0,
          -4,
          "#363c85",
          j % 4 === 0 ? "#80cde5" : "#8d8ddd",
          "#513775",
        );
        c.fill();
        diamond(0, -r * 0.7, 1.35, 2, "#cce5ff");
      }
      dot(0, 0, 5, P.sill);
      dot(0, 0, 4, P.mortar);
      diamond(0, 0, 2.5, 3.5, P.rim);
      glow(0, 0, r * 1.6, "#7bd5f529");
    }
    function arcade() {
      // The thin piers are recessed behind the running lane. Their lower
      // faces fade into the atmospheric palette of the distant district.
      const cx = w * 0.5,
        cy = 63,
        R = cx - 15;
      const stone = ["#956074", "#3d5c76", "#554879"][zone];
      const shade = ["#77516a", "#31516a", "#453a68"][zone];
      const warm = ["#efac77", "#b99581", "#aa8bc4"][zone];
      for (let i = 0; i < 2; i++) {
        c.save();
        if (i) {
          c.translate(w, 0);
          c.scale(-1, 1);
        }
        c.globalAlpha = 0.68;
        rect(
          3,
          cy - 5,
          12,
          h - cy + 5,
          gradient(3, 0, 15, 0, shade, stone, warm),
        );
        line(7, cy, 7, h - 8, shade, 2);
        line(12, cy, 12, h - 8, warm, 1);
        for (let j = 0; j < 5; j++)
          line(3, cy + j * 17, 14, cy + j * 17, shade, 0.9);
        rect(2, h - 11, 15, 10, stone);
        rect(1, h - 11, 17, 1.2, warm);
        rect(0, h - 6, 19, 5, shade);
        c.globalAlpha = 0.91;
        rect(2, cy - 7, 15, 10, stone);
        rect(0, cy - 7, 19, 4, shade);
        rect(0, cy - 8, 19, 1, warm);
        rect(2, cy, 15, 1, warm);
        c.restore();
      }
      c.save();
      c.translate(cx, cy);
      c.beginPath();
      c.moveTo(-cx, -cy);
      c.lineTo(cx, -cy);
      c.lineTo(cx, -8);
      c.lineTo(R, -8);
      c.arc(0, 0, R, -0.15, -Math.PI + 0.15, true);
      c.lineTo(-cx, -8);
      c.closePath();
      c.fillStyle = gradient(0, -cy, 0, -8, P.mortar, shade, stone + "da");
      c.fill();
      const count = 17,
        step = Math.PI / count;
      for (let j = 0; j < count; j++) {
        const a = Math.PI + j * step;
        c.beginPath();
        c.arc(0, 0, R + 10, a, a + step);
        c.arc(0, 0, R, a + step, a, true);
        c.closePath();
        c.fillStyle = j % 2 === 0 ? stone : shade;
        c.fill();
        c.lineWidth = 0.85;
        c.strokeStyle = P.mortar + "87";
        c.stroke();
      }
      for (const r of [R, R + 10]) {
        c.beginPath();
        c.arc(0, 0, r, Math.PI, TAU);
        c.lineWidth = r === R ? 2 : 1;
        c.strokeStyle = warm;
        c.stroke();
      }
      c.restore();
      for (const x of [15, w - 15]) {
        diamond(x, 12, 5, 7, P.sill);
        diamond(x, 12, 2, 4, warm);
      }
      rect(0, 0, w, 3, P.mortar);
      diamond(cx, 8, 7, 8, copper);
      diamond(cx, 8, 4, 5, P.rim);
      lantern(cx, 30);
    }
    function tiles(y, depth) {
      const n = Math.round(w / 15),
        span = w / n;
      rect(0, y, w, depth + 2, P.dark);
      for (let i = 0; i < n; i++) {
        let x = i * span,
          d = depth - rnd() * 1.5,
          k = rnd() > 0.5 ? 0 : 1;
        const tones = P.tiles;
        round(x + 0.2, y, span - 0.35, d, 3, tones[0]);
        round(
          x + 1.2,
          y,
          span - 2,
          d - 2,
          3,
          gradient(
            x,
            y,
            x + span,
            y,
            tones[1],
            tones[2 + k],
            tones[3 + k],
            tones[1],
          ),
        );
        line(x + 2, y + d - 4, x + span - 2, y + d - 4, "#52233b84", 1.5);
        line(x + 2, y + d - 3, x + span - 2, y + d - 3, "#ffdb8c74", 1);
        line(
          x + span * 0.69,
          y + 3,
          x + span * 0.7,
          y + d - 6,
          "#fff4a899",
          1.25,
        );
      }
      rect(0, y, w, 2, P.rim);
      rect(0, y, w, 1.25, P.top);
    }
    function awning() {
      rect(0, 0, w, 46, gradient(0, 19, 0, 46, "#0e0d27eb", "#0e0d2700"));
      rect(0, 0, w, 23, P.dark);
      rect(0, 18, w, 4, P.side);
      rect(0, 21, w, 1.4, P.rim);
      rect(0, 23, w, 3, dark);
      for (let x = 5; x < w - 5; x += 23) {
        poly(dark, x, 26, x + 10, 26, x + 7, 33, x + 2, 33);
        rect(x + 1, 26, 7, 4, P.bevel);
        rect(x + 1, 26, 2, 5, P.side);
        dot(x + 4, 28, 1, P.rim);
      }
      tiles(0, 17);
    }
    function tower() {
      masonry();
      const bays = Math.max(1, Math.round(w / 82)),
        sw = (w - 16) / bays;
      for (let floor = 0, y = 74; y < h - 24; y += 147, floor++) {
        const gate = zone === 1 && floor % 2 === 0 && sw > 60;
        for (let i = 0; i < bays; i++) {
          const x = 8 + sw * (i + 0.5),
            r = Math.min(16, sw * 0.24);
          if (gate) {
            c.save();
            c.translate(x, y);
            waterway(sw);
            c.restore();
          } else if (
            zone === 2 &&
            sw > 52 &&
            ((floor + i + id) % 2 === 0 || (bays === 1 && floor === 0))
          ) {
            c.save();
            c.translate(x, y + 4);
            rose(Math.min(27, sw * 0.35));
            c.restore();
          } else {
            const lit = rnd() < (zone === 2 ? 0.7 : 0.5);
            windowBay(x, y, r, lit, rnd() < 0.18);
          }
          if (i > 0 && sw > 60 && (floor === 0 ? i % 2 : rnd() < 0.22))
            lantern(x - sw * 0.5, y - 9);
        }
      }
      edge(false);
      edge(true);
      awning();
      for (let i = 0; i < Math.ceil(w / 160); i++) {
        const x = i === 0 ? (id % 2 ? 17 : w - 17) : 22 + rnd() * (w - 44);
        const dir = x < w / 2 ? 1 : -1;
        vine(x, 17, 21 + rnd() * 42, dir);
        vine(x + dir * 12, 18, 9 + rnd() * 16, dir);
        for (let j = 0; j < 6; j++)
          leaf(
            x + dir * (j * 5 - 6),
            18 + rnd() * 6,
            7 + rnd() * 9,
            rnd() * Math.PI,
            pick(P.leaf),
          );
      }
      if (h > 120) {
        rect(
          0,
          h - 14,
          w,
          14,
          gradient(0, h - 14, 0, h, "#10142c00", "#070e24a9"),
        );
        rect(0, h - 6, w, 2, P.bevel);
        rect(0, h - 4, w, 4, "#0b1025");
      }
    }
    function shelf() {
      const lift = kind === "lift";
      if (lift) {
        c.save();
        c.translate(w / 2, h - 2);
        const n = 9,
          step = (w - 14) / n,
          half = step * n * 0.5;
        for (let i = 0; i < n; i++) {
          const x = -half + i * step,
            f = x / half,
            f2 = (x + step) / half;
          const col = i % 2 ? P.cloth : "#ffe0a4";
          c.beginPath();
          c.moveTo(x, 0);
          c.quadraticCurveTo(x * 0.89, 21, x * 0.47, 29 - f * f * 7);
          c.quadraticCurveTo(
            (x + 0.5 * step) * 0.47,
            35,
            (x + step) * 0.47,
            29 - f2 * f2 * 7,
          );
          c.quadraticCurveTo((x + step) * 0.89, 21, x + step, 0);
          c.closePath();
          c.fillStyle = col;
          c.fill();
        }
        c.beginPath();
        c.moveTo(-half, 0);
        c.quadraticCurveTo(-half * 0.84, 16, -half * 0.47, 23);
        c.quadraticCurveTo(0, 39, half * 0.47, 23);
        c.quadraticCurveTo(half * 0.84, 16, half, 0);
        c.closePath();
        c.fillStyle = gradient(
          0,
          0,
          0,
          30,
          "#17122ec9",
          "#17122e15",
          "#17122e6b",
        );
        c.fill();
        c.strokeStyle = P.dark;
        c.lineWidth = 2;
        c.stroke();
        for (let s of [-1, 1]) {
          line(half * s, -6, 0, 33, P.dark, 3);
          line(half * s, -6, 0, 33, P.rim, 1.4);
        }
        round(-13, 28, 26, 8, 3, copper);
        rect(-12, 29, 24, 2, P.rim);
        rect(-8, 36, 16, 3, dark);
        c.restore();
      } else {
        for (let j of [-1, 1]) {
          const x = j < 0 ? 12 : w - 12;
          poly(dark, x, h - 3, x - 26 * j, h - 3, x - 9 * j, h + 6, x, h + 15);
          line(x, h + 9, x - 17 * j, h - 1, copper, 1);
          diamond(x, h + 11, 2, 3, P.rim);
        }
      }
      round(-1, 0, w + 2, h, 4, P.dark);
      round(1, 1, w - 2, h - 4, 3, lift ? "#264259" : P.side);
      rect(3, h - 9, w - 6, 6, dark);
      rect(5, h - 4, w - 10, 1, P.rim);
      tiles(0, h - 9);
      for (let x = 8; x < w - 2; x += 13) dot(x, h - 5, 1.2, P.rim);
      diamond(w / 2, h - 5, 11, 8, P.dark);
      diamond(w / 2, h - 5, 8, 5, P.rim);
      diamond(w / 2, h - 5, 4, 3, lift ? "#58f6ff" : P.dark);
    }
    function spring() {
      round(-1.5, 1, w + 3, h, 5, dark);
      round(0.5, 1, w - 1, h - 5, 5, "#92452f");
      round(0.5, 0, w - 1, 6, 3, "#fff1a5");
      rect(5, 2, w - 10, 2, "#ffa33c");
      for (let x = 10; x <= w - 7; x += 9) {
        line(x - 4, 7, x, 13, P.top, 2);
        line(x + 4, 7, x, 13, copper, 2);
      }
      rect(2, h - 4, w - 4, 3, copper);
      rect(4, h - 4, w - 8, 1, P.rim);
      for (let x of [3, w - 10]) {
        round(x, 2, 7, h - 3, 3, P.dark);
        dot(x + 3.5, 8, 2, P.rim);
      }
      poly(dark, w / 2 - 17, h - 2, w / 2 + 17, h - 2, w / 2, h + 8);
      diamond(w / 2, h - 2, 7, 4, P.rim);
    }
    if (kind === "arcade") arcade();
    else if (kind === "tower") tower();
    else if (kind === "spring") spring();
    else shelf();
    return { canvas, margin, width, height, lights };
  }

  window.drawArcade = function (c, b, zone) {
    if (zone !== district) {
      cache.clear();
      district = zone;
    }
    const key = "arcade:" + b.w;
    let art = cache.get(key);
    if (!art) {
      art = paint({ kind: "arcade", id: 0, w: b.w, h: 151 }, zone);
      cache.set(key, art);
    }
    c.drawImage(
      art.canvas,
      -art.margin,
      b.h - art.margin,
      art.width,
      art.height,
    );
  };

  window.drawTerrain = function (c, b, time, zone, still) {
    if (zone !== district) {
      cache.clear();
      district = zone;
    }
    const key = [b.id, b.kind, b.w, b.h].join(":");
    let art = cache.get(key);
    if (!art) {
      art = paint(b, zone);
      cache.set(key, art);
    }
    const { canvas, margin, width, height, lights } = art;
    c.drawImage(canvas, -margin, -margin, width, height);
    const t = still ? 0 : time;
    if (b.kind === "spring") {
      c.save();
      const x = b.w / 2,
        phase = (t * 1.3) % 1;
      const g = c.createLinearGradient(0, 0, 0, -50);
      g.addColorStop(0, "#ffc75980");
      g.addColorStop(1, "#ffac4100");
      c.fillStyle = g;
      c.fillRect(3, -50, b.w - 6, 51);
      c.lineWidth = 4;
      c.lineCap = "round";
      c.lineJoin = "round";
      for (let j = 0; j < 3; j++) {
        const n = j + phase,
          y = -3 - n * 12;
        c.globalAlpha = Math.max(0, Math.sin((Math.PI * n) / 3));
        c.beginPath();
        c.moveTo(x - 12, y);
        c.lineTo(x, y - 8);
        c.lineTo(x + 12, y);
        c.strokeStyle = "#9f471a";
        c.lineWidth = 6;
        c.stroke();
        c.strokeStyle = "#fffcab";
        c.lineWidth = 3.5;
        c.stroke();
      }
      for (let i = 0; i < 11; i++) {
        const f = (t * 0.82 + i * 0.38) % 1;
        c.globalAlpha = 0.75 * Math.sin(f * Math.PI);
        c.fillStyle = "#ffffb7";
        c.fillRect((0.1 + ((i * 0.619) % 0.8)) * b.w, -f * 59, 1.5, 5);
      }
      c.restore();
    } else if (b.kind === "lift") {
      c.save();
      for (let side of [-1, 1]) {
        const x = side < 0 ? 7 : b.w - 7;
        c.beginPath();
        c.moveTo(x - 4, 13);
        const end = 13 + Math.sin(t * 4 + b.id + side) * 4;
        c.quadraticCurveTo(x + side * 7, 26, x + end, 46);
        c.lineTo(x + end + 1, 39);
        c.lineTo(x + end + 7, 44);
        c.quadraticCurveTo(x + side * 7 + 6, 26, x + 4, 13);
        c.fillStyle = "#d25135";
        c.fill();
        c.strokeStyle = "#ffa44c";
        c.lineWidth = 0.7;
        c.stroke();
        c.fillStyle = "#fedb8d";
        c.beginPath();
        c.arc(x, 12, 3.5, 0, TAU);
        c.fill();
      }
      c.restore();
    } else if (lights.length && !still) {
      c.save();
      for (let [x, y] of lights) {
        c.globalAlpha =
          0.6 + 0.28 * Math.sin(x + t * 3) + 0.12 * Math.cos(y + t * 7);
        c.fillStyle = "#fff5c5";
        c.beginPath();
        c.arc(x, y, 2.6, 0, TAU);
        c.fill();
      }
      c.restore();
    }
  };
})();
