/* Sky post. Architecture painted once at double density; sailcloth, mail and
   villagers animate independently of the scenery and retain natural idle poses. */
(() => {
  const { PI, sin, cos, abs, max } = Math,
    turn = PI * 2;
  const ink = "#10172c",
    plum = "#42293d",
    deep = "#222743",
    cedar = "#884543",
    wood = "#bd6745",
    gold = "#ffbd61",
    butter = "#ffedaa",
    frost = "#fff5d8",
    teal = "#18717b",
    jade = "#4bb296",
    red = "#dd4834";
  const buildings = new Map(),
    stencils = new Map();
  function brushes(c) {
    function paint(fill, edge, width = 1.3, p) {
      if (fill) {
        c.fillStyle = fill;
        if (p) c.fill(p);
        else c.fill();
      }
      if (edge) {
        c.strokeStyle = edge;
        c.lineWidth = width;
        if (p) c.stroke(p);
        else c.stroke();
      }
    }
    function shape(d, fill, edge, width) {
      let p = stencils.get(d);
      if (!p) {
        p = new Path2D(d);
        stencils.set(d, p);
      }
      paint(fill, edge, width, p);
      return p;
    }
    function rect(x, y, w, h, fill, edge, width, r = 0) {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      paint(fill, edge, width);
    }
    function oval(x, y, w, h, fill, edge, width, a = 0) {
      c.beginPath();
      c.ellipse(x, y, w, h, a, 0, turn);
      paint(fill, edge, width);
    }
    function line(x, y, X, Y, col, width = 1) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(X, Y);
      paint(null, col, width);
    }
    function grad(y, Y, ...colors) {
      const g = c.createLinearGradient(0, y, 0, Y);
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
      return g;
    }
    function glow(x, y, r, col) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col.slice(0, 7) + "00");
      oval(x, y, r, r, g);
    }
    function group(x, y, angle, scale, fn) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(scale, scale);
      fn();
      c.restore();
    }
    function sparkle(x, y, r, col) {
      group(x, y, 0, r, () =>
        shape("M0 -1Q.1 -.1 .77 0Q.1 .05 0 1Q-.1 .1 -.77 0Q-.1 -.1 0 -1", col),
      );
    }
    function mail(x, y, r, angle) {
      group(x, y, angle, r, () => {
        rect(-12, -8, 24, 16, "#ffda90", ink, 1.4, 1.5);
        shape("M-11 7L0 -2L11 7Z", "#fff2bd", wood, 0.55);
        shape("M-11 -7H11Q2 3 0 3Q-2 3 -11 -7Z", frost, wood, 0.75);
        oval(0, 2, 2.2, 2.2, red, "#ac422a", 0.5);
      });
    }
    return { shape, rect, line, oval, grad, group, glow, sparkle, mail };
  }

  function coat(c, kind, lit) {
    const { shape, rect, line, oval, grad, group, glow, sparkle, mail } =
      brushes(c);
    const litGlass = lit
      ? ["#fef6aa", "#ffae45", "#ec5238"]
      : ["#ffdb8f", "#ff9952", "#ac3b3a"];
    function pot(x, y, s, hue, flowers = true) {
      group(x, y, 0, s, () => {
        shape("M-10 -13L-7 -1Q0 1 7 -1L10 -13Z", hue, ink, 1.5);
        rect(-11, -14, 22, 4, gold, ink, 0.9, 1.2);
        line(-5, -7, 6, -7, plum, 1);
        for (let j = 0; j < 7; j++) {
          const a = (j - 3) * 0.46;
          group(0, -14, a, 1, () => {
            const l = 13 + cos(j * 4) * 5;
            oval(
              0,
              -l * 0.55,
              3.6,
              l * 0.66,
              ["#1b5252", "#3f8c62", "#8bb85c"][j % 3],
              ink,
              0.75,
            );
            line(0, 0, 0, -l, "#a4d172", 0.75);
            if (j % 2 && flowers) {
              oval(
                0,
                -l - 2,
                3.6,
                3.6,
                j === 1 ? gold : "#ff7d62",
                cedar,
                0.65,
              );
              oval(-0.8, -l - 3, 1.4, 1.4, butter);
            }
          });
        }
      });
    }
    function beam(x, y, X, Y, w) {
      line(x, y, X, Y, ink, w + 2);
      line(x, y, X, Y, cedar, w);
      line(x, y - 1.2, X, Y - 1.2, "#e6924d", w * 0.3);
    }
    function windowPane(x, y, w, h) {
      group(x, y, 0, 1, () => {
        const a = w / 2;
        c.beginPath();
        c.roundRect(-a, -h, w, h, [a, a, 2, 2]);
        paintPane();
        function paintPane() {
          c.strokeStyle = ink;
          c.lineWidth = 7;
          c.stroke();
          c.strokeStyle = wood;
          c.lineWidth = 4;
          c.stroke();
          c.fillStyle = grad(-h, 0, ...litGlass);
          c.fill();
        }
        line(0, -h, 0, 0, plum, 2);
        line(-a, -h + a, a, -h + a, plum, 2);
        line(-a, -(h - a) / 2, a, -(h - a) / 2, plum, 2);
        line(-a + 2, -h + a + 3, -a + 2, -6, butter, 1.3);
        rect(-a - 4, -2, w + 8, 6, cedar, ink, 1, 1);
        rect(-a - 5, -3, w + 10, 2, gold);
        glow(0, -h * 0.55, w * 1.2, "#ffb93144");
      });
    }
    function awning(x, y, w, n, palette) {
      group(x, y, 0, 1, () => {
        const s = w / n;
        rect(-w / 2, 8, w, 21, "#24142380");
        for (let i = 0; i < n; i++) {
          const l = i * s - w / 2,
            col = palette[i % 2];
          c.beginPath();
          c.moveTo(l * 0.87, 0);
          c.lineTo((l + s) * 0.87, 0);
          c.lineTo(l + s, 14);
          c.quadraticCurveTo(l + s / 2, 23, l, 14);
          c.closePath();
          c.fillStyle = col;
          c.fill();
          c.strokeStyle = plum;
          c.lineWidth = 0.8;
          c.stroke();
          line(l + 0.8, 12, l + s - 0.8, 12, butter, 0.8);
          line(l * 0.87 + 1, 2, l + 1, 11, "#fff8cd77", 1.3);
        }
        beam(-w * 0.45, -1, w * 0.45, -1, 3);
      });
    }
    function roof(x, y, w, h, palette) {
      group(x, y, 0, 1, () => {
        const slab = shape(
          "M-112 0Q-97 0 -72 -50H72Q97 0 112 0Q96 10 0 7Q-96 10 -112 0Z",
          null,
        );
        c.save();
        c.scale(w / 224, h / 50);
        c.fillStyle = plum;
        c.strokeStyle = ink;
        c.lineWidth = 3;
        c.fill(slab);
        c.stroke(slab);
        c.clip(slab);
        for (let j = 4; j >= 0; j--) {
          const y = -j * 12;
          for (let k = -8; k <= 8; k++) {
            const x = k * (15 - j * 0.8) + (j % 2) * 7;
            group(x, y, 0, 1, () => {
              const col =
                palette[(k * k + 5 * j + 13 * k + 200) % palette.length];
              shape("M-7 -13H8L9 0Q1 7 -8 0Z", col, plum, 0.8);
              shape("M-5 -11L-4 -2Q0 1 5 0", null, "#ffcc7275", 1.6);
            });
          }
        }
        c.restore();
        line(-w * 0.325, -h, w * 0.325, -h, gold, 2.4);
        beam(-w * 0.46, 5, w * 0.46, 5, 4);
      });
    }
    function door(x) {
      group(x, 0, 0, 1, () => {
        rect(-18, -59, 36, 60, "#422d37", ink, 4, [17, 17, 0, 0]);
        for (let k = -2; k <= 2; k++) line(k * 6, -47, k * 6, -2, "#a25941", 4);
        rect(
          -15,
          -54,
          30,
          21,
          grad(-51, -28, ...litGlass),
          plum,
          2,
          [15, 15, 0, 0],
        );
        line(0, -53, 0, -33, plum, 1.6);
        line(-13, -42, 13, -42, plum, 1.6);
        rect(-12, -28, 24, 6, ink, gold, 1.4, 1);
        oval(-10, -15, 2.7, 2.7, gold, ink, 1);
        rect(-21, -4, 42, 4, wood, ink, 0.8);
      });
    }
    const terra = ["#be493d", "#bf4833", "#d55531", "#df6635", "#ea7843"];
    if (kind === "post") {
      rect(
        -95,
        -125,
        190,
        125,
        grad(-125, 0, "#45283e", "#f1af70", "#cc7850", "#873f3c"),
        ink,
        3,
      );
      for (let i = -7; i <= 7; i++) {
        const x = i * 12;
        for (let j = 0; j < 5; j++) {
          const y = -10 - j * 22 + sin(i * 2 + j) * 5;
          rect(x, y, 8, 3, "#7d343741", null, 0, 1);
        }
      }
      for (const x of [-91, -29, 29, 91]) beam(x, -115, x, 0, 6);
      for (const y of [-104, -69, -13, -5]) beam(-96, y, 96, y, 5);
      for (const a of [-1, 1]) {
        beam(a * 91, -81, a * 66, -104, 4);
        beam(a * 29, -74, a * 58, -103, 4);
        windowPane(a * 60, -24, 33, 40);
        pot(a * 75, 0, 0.89, wood);
        pot(a * 48, 0, 0.68, teal);
      }
      rect(56, -183, 21, 47, wood, ink, 2);
      for (let j = 0; j < 4; j++) {
        rect(56, -180 + 10 * j, 21, 6, cedar);
        rect(57 + 7 * (j % 2), -180 + 10 * j, 10, 5, "#d48953");
      }
      rect(52, -186, 29, 7, cedar, ink, 1.8, 1.5);
      rect(53, -186, 27, 2, gold);
      roof(0, -114, 225, 48, terra);
      shape(
        "M-52 -107L0 -183L52 -107V-79H-52Z",
        grad(-184, -89, "#9b453d", "#efaa63", "#71404a"),
        ink,
        2,
      );
      for (let i = -5; i <= 5; i++)
        line(8 * i, -171 + 12 * abs(i), 8 * i, -81, "#63263655", 1.4);
      for (const a of [-1, 1]) {
        beam(a * 45, -106, a * 45, -80, 5);
        beam(0, -177, a * 53, -106, 9);
        line(0, -185, a * 56, -109, gold, 2.2);
        line(a * 8, -155, a * 37, -111, plum, 3);
      }
      beam(0, -201, 0, -181, 2);
      oval(0, -201, 3.4, 3.4, gold, ink, 1);
      oval(0, -120, 24, 24, teal, ink, 3);
      oval(0, -120, 21, 21, deep, gold, 2);
      for (const a of [-1, 1]) {
        c.save();
        c.translate(0, -120);
        c.scale(a, 1);
        shape(
          "M11 -2Q26 -1 39 -12Q38 -6 33 -3L37 -4Q34 2 27 3L32 3Q26 9 15 7Z",
          butter,
          plum,
          1.5,
        );
        c.restore();
      }
      mail(0, -120, 1.43, -0.11);
      sparkle(0, -136, 4, gold);
      door(0);
      awning(0, -89, 184, 13, [red, "#ffe0a2"]);
      for (const a of [-1, 1]) {
        const h = 63 + (a > 0 ? 13 : 0);
        rect(a * 106 - 3, -h, 6, h, cedar, ink, 1);
        rect(
          a * 106 - 13,
          -h,
          26,
          34,
          a > 0 ? "#bf3e35" : teal,
          ink,
          1.8,
          [10, 10, 3, 3],
        );
        rect(a * 106 - 9, -h + 9, 18, 4, ink, gold, 0.8, 1);
        mail(a * 106, -h + 23, 0.59, 0);
      }
    } else if (kind === "tea") {
      rect(-63, -75, 126, 73, "#40253b", ink, 3, 3);
      rect(-51, -69, 102, 45, grad(-69, -20, "#6c3843", "#ed8741", "#f2b853"));
      for (let i = -3; i <= 3; i++) {
        const x = i * 14;
        rect(x - 5, -57, 10, 13, "#38656a", plum, 1, 3);
        rect(x - 3, -59, 6, 3, gold);
        oval(x, -50, 2, 2, i % 2 ? butter : "#ff9454");
      }
      beam(-55, -44, 55, -44, 3);
      for (const x of [-59, 59]) beam(x, -92, x, 0, 5);
      rect(-64, -32, 128, 33, grad(-35, 0, "#9e4938", "#612c3d"), ink, 2, 2);
      for (let i = -4; i <= 4; i++) beam(i * 13, -31, i * 13, -1, 2);
      beam(-68, -31, 68, -31, 6);
      for (let n = 0; n < 4; n++) {
        const x = n * 12 - 44;
        oval(x, -36, 5.8, 4.8, frost, plum, 1);
        oval(x, -38, 5.1, 1.5, wood, plum, 0.9);
      }
      group(19, -43, 0, 1, () => {
        oval(13, -1, 8, 7, null, ink, 3);
        shape("M-9 -2L-19 -6L-21 -11L-26 -10L-20 -1L-9 7Z", teal, ink, 1);
        oval(0, 1, 13, 10, teal, ink, 1.4);
        rect(-9, -9, 18, 3, gold, ink, 1, 1);
        oval(0, -11, 3, 2, gold, plum, 1);
        sparkle(-2, 1, 6, butter);
      });
      roof(0, -85, 160, 25, ["#155260", "#268687", "#3ba394", "#14606b"]);
      for (let i = -2; i <= 2; i++)
        pot(i * 18, -109, 0.56 + 0.08 * sin(i), cedar);
      awning(0, -82, 160, 13, [teal, "#ffdc98"]);
      for (const a of [-1, 1]) {
        pot(a * 66, -2, 1.2, wood);
        pot(a * 45, -3, 0.78, teal);
        pot(a * 67, -67, 0.69, wood, false);
      }
      oval(0, -15, 14, 12, teal, butter, 1.4);
      shape("M-7 -9Q-9 -21 7 -22Q8 -9 -7 -9Z", "#a7c763", butter, 1.3);
      line(-8, -7, 4, -19, butter, 1.1);
    } else if (kind === "mill") {
      shape(
        "M-57 0L-28 -156H28L57 0Z",
        grad(-154, 0, "#675368", "#f5ba7c", "#b7604e"),
        ink,
        2.8,
      );
      for (let i = 0; i < 7; i++) {
        const w = i * 2.9 + 30;
        line(-w, -140 + 17 * i, w, -140 + 17 * i, "#74414c66", 1.4);
        rect(
          -w + 7 + (i % 3) * 8,
          -136 + i * 17,
          12,
          6,
          "#ae655155",
          null,
          0,
          1,
        );
        rect(w - 23, -136 + i * 17, 16, 6, "#91363844", null, 0, 1);
      }
      door(0);
      for (const a of [-1, 1]) {
        beam(a * 51, -1, a * 23, -155, 5);
        windowPane(a * 33, -24, 12, 26);
      }
      windowPane(0, -95, 21, 35);
      beam(-64, -72, 64, -72, 7);
      for (let i = -6; i <= 6; i++) line(i * 10, -94, i * 10, -76, deep, 2.8);
      beam(-64, -94, 64, -94, 3);
      for (const a of [-1, 1]) beam(a * 55, -71, a * 44, -51, 4);
      shape(
        "M-40 -149Q-25 -187 0 -202Q25 -187 40 -149Z",
        grad(-200, -150, red, cedar),
        ink,
        3,
      );
      for (let k = -2; k <= 2; k++) line(0, -199, 15 * k, -150, gold, 1);
      beam(-43, -149, 43, -149, 5);
      for (const a of [-1, 1]) pot(a * 60, -1, 0.95, teal);
    } else {
      // The keystone and both jambs are brass-bound blue stone.
      const vault = "M-47 0V-88A47 47 0 0 1 47 -88V0Z";
      shape(
        vault,
        lit
          ? grad(-130, 0, "#752846", "#ef7746", "#ffe4a0")
          : grad(-130, 0, "#2a314d", "#10142c", "#39304d"),
        ink,
        5,
      );
      if (!lit) {
        for (let i = -4; i <= 4; i++)
          line(i * 9, -120 + abs(i) * 6, i * 9, 0, "#070f21aa", 2);
        for (let j = -1; j <= 1; j++)
          line(-39, -58 + j * 26, 39, -58 + j * 26, plum, 3);
        line(0, -122, 0, 0, "#0e132b", 3);
      }
      for (let i = 0; i < 17; i++) {
        const a = -PI + (i * PI) / 17,
          b = a + PI / 17;
        c.beginPath();
        c.arc(0, -84, 56, a, b);
        c.arc(0, -84, 41, b, a, true);
        c.closePath();
        c.fillStyle = ["#414465", "#575473", "#333f67"][i % 3];
        c.fill();
        c.lineWidth = 1.4;
        c.strokeStyle = ink;
        c.stroke();
      }
      for (const r of [42, 54]) {
        c.beginPath();
        c.arc(0, -84, r, -PI, 0);
        c.strokeStyle = r === 42 && lit ? butter : gold;
        c.lineWidth = 1.9;
        c.stroke();
      }
      for (const a of [-1, 1]) {
        const x = a * 48;
        rect(
          x - 8,
          -83,
          16,
          83,
          grad(-84, 0, "#4d536d", "#232d4f", "#56516c"),
          ink,
          1.8,
        );
        line(x, -81, x, -10, gold, 1);
        for (const y of [-91, -82, -18, -9])
          rect(x - 12, y, 24, 7, wood, ink, 1.7, 1.5);
        for (const y of [-39, -63]) {
          oval(x, y, 5, 5, deep, gold, 0.8);
          sparkle(x, y, 4, lit ? frost : gold);
        }
      }
      oval(0, -126, 17, 17, deep, ink, 2.5);
      oval(0, -126, 15, 15, deep, gold, 1.7);
      shape("M3 -137A10.5 10.5 0 1 0 10 -122A10 10 0 0 1 3 -137Z", butter);
      sparkle(6, -130, 5, frost);
      if (!lit) {
        oval(0, -60, 22, 22, ink, gold, 2);
        oval(0, -60, 17, 17, "#6c4552", wood, 1.2);
        rect(-6, -72, 12, 16, null, butter, 2.5, 7);
        rect(-10, -63, 20, 14, gold, ink, 1.7, 2);
        oval(0, -57, 2.6, 2.6, ink);
        line(0, -56, 0, -53, ink, 2);
      } else glow(0, -45, 90, "#ffd48691");
      rect(-59, -6, 118, 7, wood, ink, 1.5);
      rect(-52, -7, 104, 3, butter);
    }
  }

  window.drawHouse = function (c, t, kind, lit, still) {
    if (still) t = 0.5;
    const key = kind + Number(!!lit);
    if (!buildings.has(key)) {
      const tile = document.createElement("canvas");
      tile.width = 592;
      tile.height = 501;
      const b = tile.getContext("2d");
      b.scale(2, 2);
      b.translate(148, 240);
      b.lineCap = b.lineJoin = "round";
      coat(b, kind, lit);
      buildings.set(key, tile);
    }
    c.save();
    c.lineCap = c.lineJoin = "round";
    c.drawImage(buildings.get(key), -148, -240, 296, 250.5);
    const { shape, line, oval, grad, group, glow, sparkle, mail } =
      brushes(c);
    if (kind === "mill") {
      group(0, -152, t * 0.41 + 0.48, 1, () => {
        for (let i = 0; i < 4; i++) {
          c.rotate(PI * 0.5);
          shape(
            "M5 -13L74 -21L74 -1H7Z",
            grad(-20, 0, "#fff6bc", "#eea459"),
            ink,
            2,
          );
          shape("M49 -18L67 -20V-1H49Z", red);
          line(9, -7, 73, -11, wood, 1);
          for (let k = 0; k < 6; k++)
            line(12 + k * 12, -14 - k * 1.2, 12 + k * 12, -1, cedar, 1.4);
          line(0, 0, 78, 0, ink, 5);
          line(0, 0, 78, 0, wood, 2.5);
        }
        oval(0, 0, 14, 14, cedar, ink, 2);
        oval(0, 0, 11, 11, deep, gold, 1.5);
        sparkle(0, 0, 10, lit ? frost : gold);
      });
    }
    if (kind === "post" || kind === "tea") {
      const a = kind === "post" ? 103 : 69,
        y = kind === "post" ? -108 : -66;
      c.beginPath();
      for (let i = 0; i <= 20; i++) {
        const k = (i - 10) / 10;
        c.lineTo(k * a, y + 18 * (1 - k * k) + sin(t * 1.5 + 3 * k));
      }
      c.strokeStyle = ink;
      c.lineWidth = 1.2;
      c.stroke();
      for (let j = -5; j <= 5; j++) {
        if (kind === "post" && abs(j) < 2) continue;
        const k = j / 5,
          Y = y + 18 * (1 - k * k) + sin(t * 1.5 + 3 * k),
          x = k * a;
        line(x, Y, x, Y + 5, ink, 1);
        oval(x, Y + 6, 3, 3.8, j % 2 ? gold : butter, ink, 0.9);
        glow(x, Y + 6, 12 + sin(t * 3 + j), lit ? "#ffcd5be3" : "#ffbe4e8e");
        oval(x, Y + 6, 1.8, 2.5, frost);
      }
      if (kind === "tea") {
        for (let i = 0; i < 4; i++) {
          const f = (t * 0.75 + i / 4) % 1;
          c.globalAlpha = sin(f * PI) * 0.57;
          oval(-6 + sin(f * 6) * 3, -51 - f * 19, 1.5 + f * 2, 2.3 + f, frost);
        }
      } else {
        group(1, -199, 0.087 * sin(t * 4), 1, () => {
          shape(
            "M0 0Q6 -3 16 0L27 -1L22 5L26 11Q18 13 11 10L0 10Z",
            red,
            plum,
            1,
          );
          sparkle(7, 4, 4, frost);
        });
        // The mechanical post sends envelopes in a little orbit.
        for (let i = 0; i < 2; i++) {
          const p = (t * 0.117 + i * 0.5) % 1;
          c.globalAlpha = Math.min(1, 12 * p, 10 * (1 - p));
          const x = 87 - 192 * p,
            y = -149 - 46 * sin(p * PI) + 5 * sin(p * 6 * PI);
          const angle = -0.18 + cos(p * 6 * PI) * 0.24;
          for (let k = 1; k < 4; k++)
            sparkle(x + 8 * k, y + 4 * sin(p * 21 + k * 0.7), 4 - k, butter);
          mail(x, y, 0.64, angle);
        }
      }
    }
    if (kind === "arch" && lit) {
      for (let k = 0; k < 17; k++) {
        const f = (k * 0.331 + t * 0.25) % 1;
        const x = sin(k * 7.113 + f * 2.32) * 32,
          y = -13 - 97 * f;
        c.globalAlpha = sin(PI * f);
        sparkle(x, y, 1.4 + 2.8 * sin(k * 4.1) ** 2, frost);
      }
    }
    c.restore();
  };

  window.drawVillager = function (c, t, kind, still) {
    if (still) t = 0.45;
    const { shape, oval, line, rect, grad, group, sparkle, mail } =
      brushes(c);
    const phase = kind === "tansy" ? 0 : kind === "moss" ? 1.67 : 3.13;
    t += phase;
    const breathe = sin(t * 3.25) * 0.65;
    const blink = still ? 0 : max(0, 1 - abs((t % 3.8) - 2.1) * 8);
    const nod = sin(t * 1.33 + phase) * 0.047;
    const chest = sin(t * 2.54) * 0.35;
    function eye(x, y, w = 3.6, h = 4.9, col = gold) {
      group(x, y, 0, 1, () => {
        c.scale(1, 1 - blink * 0.9);
        oval(0, 0, w + 0.6, h + 0.6, ink);
        oval(-0.15, -0.25, w, h, frost);
        oval(-0.6, 0.1, w * 0.85, h * 0.91, col);
        oval(-w * 0.29, 0, w * 0.64, h * 0.78, ink);
        oval(-w * 0.18, -h * 0.5, w * 0.35, h * 0.22, "white");
      });
    }
    function foot(x, w, col, shoe = false) {
      oval(x, -3.55, w, 3.6, col, ink, 1.6);
      if (shoe) line(x - w + 1, -1.8, x + w - 2, -1.8, gold, 1.2);
      else
        for (const u of [-1.8, 1.4])
          line(x + u, -3.4, x + u - 0.8, -1.1, cedar, 0.9);
    }
    c.save();
    c.lineCap = c.lineJoin = "round";
    oval(0, -0.7, 18, 2, "#08081f6e");
    if (kind === "tansy") {
      foot(-9, 6.3, gold);
      foot(8, 6.3, gold);
      c.translate(0, breathe);
      shape(
        "M-13 -29Q-23 -10 -13 -5Q1 -1 15 -6Q23 -15 14 -31Z",
        grad(-23, -4, "#18233f", "#3d527e"),
        ink,
        2,
      );
      shape("M-12 -8Q-5 -5 13 -8", null, gold, 0.8);
      shape("M-12 -29L-3 -12L8 -30Z", frost);
      shape(
        "M-3 -12L-8 -22L-13 -16L-9 -30L10 -27L7 -17L2 -21Z",
        "#45959a",
        ink,
        1,
      );
      for (let i = 0; i < 2; i++) oval(-3, -11 + i * 4, 1.25, 1.25, gold);
      group(-16, -22, -0.1 + chest * 0.2, 1, () => {
        oval(-0.4, 4, 5.3, 11.8, "#92544b", ink, 1.8, 0.4);
        mail(-1, 4, 0.81, -0.32);
        oval(3, 8, 3.4, 4, "#864130", ink, 1.3, 0.3);
      });
      group(12, -22, -0.18 + chest * 0.2, 1, () => {
        shape(
          "M-3 -4Q9 -7 11 15L8 13L6 17L3 12L1 14Q-6 4 -3 -4Z",
          "#7a4143",
          ink,
          1.7,
        );
        for (let i = 0; i < 3; i++) line(i * 3, 0, i * 3 + 1, 5, gold, 1);
      });
      group(-1, -39 + breathe * 0.6, nod, 1, () => {
        shape(
          "M-21 -18L-10 -13Q1 -17 11 -12L21 -18L19 -6Q27 19 0 19Q-25 18 -20 -5Z",
          "#944335",
          ink,
          1.9,
        );
        shape("M-20 -16L-11 -11L-16 -7Z M19 -16L11 -11L16 -6Z", gold);
        shape(
          "M-1 -4C-26 -20 -27 17 -1 17C19 17 29 -18 -1 -4Z",
          "#ffda96",
          plum,
          1.3,
        );
        for (const x of [-10, 7]) {
          oval(x, 2, 8.5, 8.8, frost);
          eye(x, 2, 4.4, 5.5, "#e78a38");
          oval(x, 2, 9.3, 9.3, null, ink, 2.9);
          oval(x, 2, 9.25, 9.25, null, gold, 1.45);
          line(x + 2, -5, x + 5, -3, "#fffaf2", 1.5);
        }
        line(-1, -1, -2, -1, plum, 2.4);
        shape("M-5 6Q-2 3 2 6L-2 12Z", gold, plum, 1.2);
        group(0, -14, -0.1, 1, () => {
          shape(
            "M-13 3L-18 -3Q-19 -9 0 -12Q14 -12 16 -8L13 1Z",
            "#213451",
            ink,
            1.8,
          );
          shape("M-16 -4Q-8 -8 14 -7L12 0L-14 1Z", teal);
          line(-15, -2, 13, -5, gold, 1.5);
          shape("M-13 0Q-31 7 -15 6Q-2 5 12 1Z", "#344a6d", ink, 1.5);
          oval(-3, -4, 4.6, 4.6, gold, ink, 1.1);
          sparkle(-3, -4, 4, frost);
        });
      });
    } else if (kind === "moss") {
      foot(-10, 6, cedar, true);
      foot(9, 6, cedar, true);
      c.translate(0, breathe);
      shape(
        "M-7 -39L-17 -43L-12 -47L-20 -52L-8 -51L-10 -56L2 -52L8 -57L12 -51L23 -51L19 -45L29 -42L24 -37L32 -30L26 -28L32 -20L26 -19L29 -10L19 -10L20 -5L8 -4Z",
        "#613740",
        ink,
        2,
      );
      shape(
        "M-14 -50L-6 -48L-8 -53L2 -49L7 -54L11 -48L20 -49L16 -44L24 -41L17 -38L25 -32L17 -31L22 -23L16 -20L19 -15L9 -20L5 -39Z",
        "#ad5d39",
      );
      for (let j = 0; j < 5; j++)
        line(
          14 + sin(j) * 4,
          -46 + 7 * j,
          19 + sin(j) * 4,
          -44 + 7 * j,
          "#ffa55a",
          1.3,
        );
      shape("M-14 -27Q-22 -6 -8 -5Q4 -2 16 -8L13 -26Z", "#3d8263", ink, 1.8);
      shape("M-14 -22L-9 -7L-2 -8L4 -23Z", "#9db950", ink, 1.2);
      line(-9, -25, 14, -7, ink, 4);
      line(-9, -25, 14, -7, wood, 2.2);
      rect(7, -17, 14, 11, wood, ink, 1.5, 2);
      line(8, -13, 19, -13, butter, 1.15);
      oval(13, -12, 1.6, 1.6, gold);
      group(-6, -34 + breathe * 0.7, nod, 1, () => {
        shape(
          "M-13 -9Q-4 -21 10 -10Q23 -6 12 8Q-1 17 -19 7L-23 3L-15 0Z",
          "#e89c55",
          ink,
          1.8,
        );
        oval(9, -11, 5.4, 5.4, "#b0674d", ink, 1.4);
        oval(9, -11, 3, 3, "#ffb37f");
        shape("M-22 3Q-15 4 -10 0Q-4 -7 6 3Q9 8 15 4Q9 17 -16 8Z", frost);
        eye(-6, -1, 3, 4.4, "#915335");
        oval(-21, 2, 4.1, 3.2, ink);
        oval(-22, 1, 1.15, 0.8, frost);
        shape("M-16 6Q-13 8 -9 5", null, plum, 1.1);
        oval(3, 5, 3.1, 1.8, "#ff9860");
        group(-8, -13, sin(t * 2.6) * 0.08, 1, () => {
          shape(
            "M-10 -2Q-17 -10 -3 -14Q10 -17 17 -28Q22 -7 12 -3Q5 2 -10 -2Z",
            "#5fa346",
            ink,
            1.7,
          );
          shape("M-10 -3Q3 -4 17 -26Q15 -3 1 -3Z", "#aacf63");
          shape("M-10 -3Q5 -6 14 -20", null, plum, 1);
        });
      });
      group(-22, -13, 0.05, 0.86, () => {
        rect(-5, -6, 13, 14, wood, ink, 1.5, 2);
        for (let i = -1; i <= 1; i++)
          oval(1 + i * 3, -10, 2.15, 5.5, jade, ink, 0.9, i * 0.72);
        line(-6, -4, 8, -4, gold, 2);
        oval(6, 2, 4.3, 3.5, "#ffca78", ink, 1.4);
      });
    } else {
      foot(-9, 6.3, plum, true);
      foot(7, 6.2, plum, true);
      c.translate(0, breathe);
      oval(15, -12, 6.8, 6.8, frost, ink, 1.7);
      shape(
        "M-12 -29Q-18 -16 -13 -5Q6 -1 13 -6L11 -29Z",
        grad(-27, -5, "#6c3544", "#b25c3e"),
        ink,
        1.8,
      );
      line(-10, -7, 10, -7, gold, 0.9);
      shape("M-12 -24L-7 -12L1 -24L-1 -25L5 -15L13 -25Z", gold, plum, 1);
      line(-4, -22, -4, -6, plum, 2.3);
      for (let j = 0; j < 2; j++) oval(-1, -15 + 4 * j, 1, 1, gold);
      for (const x of [-15, 9]) {
        oval(x, -15, 4, 8, wood, ink, 1.6, -0.2);
        oval(x, -9, 4.2, 4.4, frost, ink, 1.3);
      }
      group(4, -27, -0.1 + sin(t * 5) * 0.15, 1, () => {
        shape("M0 -4Q10 2 24 -8L22 -3L28 -3Q16 6 0 3Z", jade, ink, 1.45);
      });
      rect(-13, -29, 24, 8, teal, ink, 1, 3);
      group(-1, -39 + breathe * 0.6, nod, 1, () => {
        for (const a of [-1, 1]) {
          group(a * 7, -6, a * (0.25 + 0.09 * sin(t * 3 + a)), 1, () => {
            oval(0, -11, 5.1, 14.7, frost, ink, 1.9);
            oval(0, -12, 2.45, 10.2, "#f39876");
          });
        }
        shape(
          "M-16 -7Q-12 -17 5 -14Q20 -12 16 4Q13 16 -9 13L-18 9Q-21 4 -16 -7Z",
          frost,
          ink,
          1.8,
        );
        shape("M-16 -7Q-11 -20 5 -15Q19 -13 17 4L10 2L7 -5Z", wood, ink, 1.3);
        shape("M-17 -6L16 -6", null, plum, 5);
        for (const x of [-12, 1]) {
          oval(x, -8, 7.3, 6.3, gold, ink, 1.4);
          oval(x, -8, 5.4, 4.6, "#315574", plum, 0.9);
          line(x - 2, -10, x + 2, -11, "#b9f8ff", 1.45);
        }
        oval(15, -2, 4.5, 6, wood, plum, 1.4);
        eye(-12, 3, 2.15, 3.1, teal);
        eye(1, 3, 3.1, 3.8, teal);
        shape("M-11 6L-5 6L-8 9Z", plum);
        shape("M-8 9Q-5 11 -3 8", null, ink, 1);
        oval(8, 6, 2.7, 1.4, "#ed9978");
      });
    }
    c.restore();
  };
})();
