(() => {
  "use strict";
  const { cos, sin, abs, min, max, PI } = Math;
  const tau = PI * 2;
  const ink = "#091124",
    violet = "#34456b",
    lapis = "#192746",
    cream = "#fff1cf",
    gold = "#ffc262",
    coral = "#ff4f28";
  const fixed = new Map();
  const clamp = (x) => min(1, max(0, x));

  // Local origin is the fox's toes. Positive X points toward the nose.
  window.drawFox = function drawFox(c, p, t, still) {
    if (still) t = 0.73;
    const d = p.dash > 0;
    const wall = !d && !p.ground && p.wall;
    const air = !p.ground && !d && !wall;
    const speed = clamp(abs(p.vx) / 350);
    const running = p.ground && !d ? speed : 0;
    const stride = ((p.run || 0) * tau) / 96;
    const fall = air ? clamp(p.vy / 530) : 0;
    const rise = air ? clamp(-p.vy / 610) : 0;
    const fly = d ? 1 : 0;
    const breath = sin(t * 3.8) * 0.55 * (1 - running);
    const bounce = running * (1.5 * abs(sin(stride)) - 1);
    const chestX = wall ? 2.8 : d ? 4 : running * 2.3;
    const chestY = -17 + breath + bounce + running + fly * 1.9 - (wall ? 1 : 0);
    const lean = d
      ? 0.68
      : wall
        ? -0.21
        : running * 0.25 + rise * 0.18 - fall * 0.12;
    const time = t;
    const wind = max(speed, fly);
    const wave = sin(time * 7.3);
    const tailLift = fall * 5.5 - rise * 4 + (wall ? 1.5 : 0);
    function path(def, fill, edge, width = 1) {
      let shape;
      if (typeof def === "string") {
        shape = fixed.get(def);
        if (!shape) {
          shape = new Path2D(def);
          fixed.set(def, shape);
        }
      } else shape = def;
      if (fill) {
        c.fillStyle = fill;
        c.fill(shape);
      }
      if (edge) {
        c.strokeStyle = edge;
        c.lineWidth = width;
        c.stroke(shape);
      }
    }
    function oval(x, y, w, h, col, angle = 0) {
      c.beginPath();
      c.ellipse(x, y, w, h, angle, 0, tau);
      c.fillStyle = col;
      c.fill();
    }
    function glint(x, y, r, color = cream) {
      c.save();
      c.translate(x, y);
      c.scale(r, r);
      path(
        "M0 -1 Q.14 -.09 .8 0 Q.14 .1 0 1 Q-.07 .12 -.8 0 Q-.12 -.14 0 -1",
        color,
      );
      c.restore();
    }
    function line(x, y, x1, y1, col, w) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x1, y1);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    c.save();
    c.lineJoin = "round";
    c.lineCap = "round";
    c.scale(wall || (p.face < 0 ? -1 : 1), 1);

    // Flexible brush anchored at the sacrum. Separate tip and guard hairs.
    c.save();
    c.translate(-4 + chestX * 0.38, chestY + 6);
    const th = sin(time * 3.7 - 0.65);
    c.rotate(0.085 * th + tailLift * 0.023 - 0.12 * running - 0.12 * fly);
    c.scale(1 + 0.17 * wind, 0.99 - 0.25 * fly - 0.1 * running);
    const lift = 4.3 * th + wind * 3 + tailLift;
    const tail =
      new Path2D(`M3 -3 Q-6 0 -13 -7 C-19 -14 -24 -10 -30 ${-12 - lift}
      Q-34 ${-14 - lift} -36 ${-18 - lift} Q-41 ${-12 - lift} -37 ${-7 - lift}
      L-40 ${-9 - lift} Q-38 ${-2 - lift} -33 ${1 - lift * 0.5} L-36 ${1 - lift * 0.5}
      Q-20 12 -9 7 Q-2 6 3 1 Z`);
    path(tail, lapis, ink, 1.7);
    c.save();
    c.clip(tail);
    path(
      new Path2D(
        `M-42 -42 H1 V0 Q-15 -8 -18 -6 Q-33 ${-9 - lift} -38 ${-13 - lift}Z`,
      ),
      violet,
    );
    path("M-42 6 Q-31 5 -22 3 L-24 5 Q-14 1 -7 3 L5 0 V16 H-42Z", ink);
    path(
      new Path2D(`M-44 -42 H-20 L-22 ${-8 - lift * 0.5} L-19 ${-4 - lift * 0.4} L-24 ${-5 - lift * 0.4}
      Q-21 0 -19 1 L-24 0 L-21 5 Q-29 4 -33 2 L-44 3 Z`),
      cream,
    );
    path(
      new Path2D(
        `M-39 ${-12 - lift} Q-36 ${-4 - lift * 0.8} -29 ${-2 - lift * 0.5} L-32 ${-2 - lift * 0.5} L-20 4 V10 H-46Z`,
      ),
      "#ddb58b",
    );
    c.restore();
    path(
      new Path2D(`M-12 -6 Q-17 -11 -24 ${-10.8 - lift * 0.45}`),
      null,
      "#f5b573",
      0.98,
    );
    c.restore();

    // Scarf streamers are two curved ribbons with a stitched selvage.
    c.save();
    c.translate(chestX - 6, chestY - 6);
    c.rotate(
      fall * 0.54 - rise * 0.1 + (wall ? 0.34 : 0.07) * (1 - wind) + 0.13 * fly,
    );
    const len = 34 + 18 * wind,
      top = -10 + wave * 3.1 + wind * 3,
      end = -10 + sin(time * 6 + 1) * 4;
    c.save();
    c.scale(0.77, 0.79);
    c.rotate(-0.085);
    const back = new Path2D(`M0 0 Q-17 8 -25 ${1 - wave * 3}
      Q-34 ${-4 - wave * 3} -42 0 L-36 -4 L-42 -7 Q-34 ${-9 - wave * 3} -27 ${-5 - wave * 3}
      Q-16 2 0 -5 Z`);
    path(back, "#ab1a2b", ink, 1.2);
    c.restore();
    const scarf = new Path2D(`M1 -3 C-12 0 -17 ${top - 8} -28 ${top - 4}
      Q${-len + 5} ${end} ${-len - 3} ${end - 3} L${-len + 2} ${end + 2} L${-len - 5} ${end + 6}
      Q${-len + 3} ${end + 9} -27 ${top + 4} C-17 ${top - 0.5} -12 9 2 3 Z`);
    path(scarf, p.silk || coral, "#691b27", 1.1);
    c.save();
    c.clip(scarf);
    path(
      new Path2D(
        `M-66 ${end + 9} Q-47 ${end + 7} -30 ${top + 2} C-18 ${top - 2} -13 4 0 1 V20 H-66Z`,
      ),
      "#c8282b",
    );
    line(-len + 6, end - 6, -len + 4, end + 10, gold, 1.55);
    line(-len + 8, end - 6, -len + 6, end + 10, cream, 0.6);
    c.restore();
    path(
      new Path2D(
        `M-2 -2.7 C-12 0 -17 ${top - 8} -28 ${top - 4} Q${-len + 3} ${end} ${-len - 3} ${end - 3}`,
      ),
      null,
      "#ffae4f",
      1.25,
    );
    c.restore();

    // Two-segment limbs keep each shoe on its contact point while the torso bobs.
    function leg(s) {
      const near = s === 1,
        hip = chestX - 1.5 + s * 3;
      let x = 6 * s,
        y = -2.6;
      if (d) {
        x = near ? -16 : -11;
        y = near ? -13 : -6;
      } else if (wall) {
        x = 10;
        y = near ? -9 : -2.8;
      } else if (air) {
        x = near ? 5 + rise * 4 : -9 - 4 * rise;
        y = near ? -4 - rise * 5 - fall * 3 : -2.8 - rise * 2;
      } else {
        x += running * (s * 13 * cos(stride) - x);
        y -= 8 * running * max(0, -s * sin(stride));
      }
      const kx = (x + hip) / 2 + 3.1,
        ky = (chestY + 4 + y) / 2 - 1.2 - max(0, (x - hip) * 0.14);
      const calf = new Path2D(`M${hip} ${chestY + 5} L${kx} ${ky} L${x} ${y}`);
      path(calf, null, ink, 7.6);
      path(calf, null, near ? lapis : "#121a33", 5.4);
      c.save();
      c.translate(x, y);
      c.rotate(
        d
          ? 0.46
          : wall
            ? -1.31
            : air && s === -1
              ? 0.72
              : running * 0.54 * max(0, -s * sin(stride)),
      );
      path("M-3 -3 Q0 -4 3 -3 L3 -.8 Q6 -.6 6 1 Q2 3 -3 2Z", ink, ink, 0.7);
      path("M-2.4 1.4 Q1 2.1 5 1.35", null, near ? "#dc9461" : "#906863", 0.9);
      line(-2, -2.4, 2, -2.8, near ? "#d78c4b" : "#966a4c", 1);
      c.restore();
    }
    function arm(s) {
      const near = s === 1;
      let x = near ? -6 : 8,
        y = chestY + 6;
      if (wall) {
        x = 12;
        y = near ? -15 : -21;
      } else if (d) {
        x = near ? -15 : 22;
        y = near ? -17 : -16;
      } else if (air) {
        x = near ? -13 : 16;
        y = near ? -13 - fall * 11 : -18 - rise * 5;
      } else {
        x += running * (-s * 12 * cos(stride) - x + 1);
        y -= running * abs(cos(stride)) * 5.2;
      }
      const elbowX = (x + chestX) / 2 - 3,
        elbowY = chestY + (d ? 1 : 4);
      const armPath = new Path2D(
        `M${chestX - s * 4} ${chestY - 3} L${elbowX} ${elbowY} L${x} ${y}`,
      );
      path(armPath, null, ink, 6.7);
      path(armPath, null, near ? violet : lapis, 4.7);
      oval(x, y, 3.5, 3.4, ink);
      oval(x + 0.8, y + 0.1, 2.15, 2.2, near ? lapis : "#121c33");
      if (near) line(x - 2, y - 1.5, x + 0.4, y - 2.8, "#f5ad58", 1);
      else if (d || air) line(x - 2.8, y - 1, x - 2, y + 2, gold, 1.2);
    }
    arm(-1);
    leg(-1);
    leg(1);
    c.save();
    c.translate(chestX, chestY);
    c.rotate(lean);
    path("M-4 -7Q-8 -5 -7 4L-9 8Q-2 9 7 6Q8 0 5 -7Z", lapis, ink, 1.4);
    path("M0 -4Q4 -4 5 4L2 6Q.4 2 -2 2Z", "#ffddb3");
    path("M-6 6 L5 -4", null, ink, 4.8);
    path("M-6 6 L5 -4", null, "#ac593c", 2.6);
    path("M-8 1 L-3 1 L-2 7 L-8 8Z", "#b65d3c", ink, 1);
    path("M-8 1L-4 4L-3 1", null, gold, 0.8);
    c.restore();
    arm(1);
    c.save();
    c.translate(chestX, chestY);
    c.rotate(lean * 0.7);
    path(
      "M-9 -9Q0 -7 8 -9Q10 -6 7 -3Q3 1 -3 -1L-9 -4Z",
      p.silk || coral,
      "#6d1f2c",
      1,
    );
    path("M-9 -8Q-3 -3 8 -6Q2 -1 -9 -4Z", "#ba232b");
    path("M-7 -3Q-2 0 5 -2", null, "#ffad42", 1.15);
    oval(3, -3.2, 2.4, 2.4, "#8d3228");
    glint(3, -3.2, 2.6, gold);
    c.restore();
    // Hood-like dark mask, tall ears and amber irises.
    c.save();
    c.translate(
      wall ? -2 : d ? 7 : 2 + running * 3.6,
      chestY - (d ? 10 : 13.8) + running * 0.9,
    );
    c.rotate(
      wall
        ? -0.11
        : d
          ? 0.11
          : running * 0.12 + fall * 0.16 - rise * 0.16 + breath * 0.04,
    );
    const twitch = still
      ? 0
      : Math.pow(max(0, sin(t * 1.42)), 32) * sin(t * 37) * 0.16;
    function ear(s) {
      c.save();
      c.translate(s * 7, -6.4);
      c.scale(s, 1);
      c.rotate(
        s * (-wind * 0.44 - rise * 0.1 + fall * 0.08) +
          twitch * (s === 1 ? 0.26 : 1),
      );
      path("M-6 1Q-2 -9 5 -16.8Q6 -18 7 -16Q9 -6 6 4Z", lapis, ink, 1.55);
      path(
        "M-3 0Q.7 -8 5 -13Q6 -7 4.1 .6L1 -1Z",
        s === 1 ? "#d35d53" : "#f58b63",
      );
      path("M-3 -.4L.3 -5L.3 -3L2 -5L3 -.6Z", "#ffe0ad");
      path("M-.6 -9Q2 -14 5.2 -16.7Q6.6 -18 7.1 -15.3", null, "#ffdd88", 1.2);
      c.restore();
    }
    ear(1);
    ear(-1);
    path(
      "M-13 0Q-13 -9 -3 -10L-6 -13Q-2 -13 1 -11L.5 -13Q5 -10 7 -10Q13 -8 13.7 -1L16 .1L14 1L17 3Q13 8 6 9Q-5 12 -11 7L-16 6L-13 4L-17 2Z",
      lapis,
      ink,
      1.4,
    );
    path("M-14 1Q-12 -9 -4 -9Q2 -9 6 -7Q1 -6 -2 -5L-3 -6Q-6 -4 -8 -1Z", violet);
    path("M-10 -6Q-7 -9 -3 -9.6L-5 -12Q-2 -12 1 -10", null, "#ffe0a0", 0.86);
    path("M6 -9Q10 -9 12 -4", null, "#ffdd8a", 1.1);
    path(
      "M-16 2Q-11 3 -6 .5Q-3 -4 2 -4Q4 -4 6 0Q7 -5 11 -5Q14 -4 14 0L16 3Q10 9 5 9Q-5 11 -12 5L-14 5L-12 4Z",
      ink,
    );
    path(
      "M-14 3Q-9 5 -7 3Q-5 5 0 5Q3 5 5 2Q7 1 10 3L13 4L16 3Q12 8 6 8.6Q-4 10 -11 6L-9 5Z",
      cream,
    );
    path("M-12 4L-9 5L-11 6L-6 7L-5 8Q0 10 4 8Q-3 8 -6 5Z", "#d9ac88");
    const blink =
      still || d ? 0 : clamp((0.07 - abs(((t + 1.51) % 3.7) - 1.85)) / 0.046);
    function eye(x, y, r) {
      c.save();
      c.translate(x, y);
      c.scale(r, (1 - blink * 0.93) * r * (d ? 0.7 : 1));
      oval(0, 0, 3.9, 4.5, ink);
      oval(0.22, 0.25, 3.65, 4.1, "#fff1a9");
      oval(0.76, -0.1, 2.95, 3.7, "#ffac22");
      oval(1.1, -0.35, 2, 3.05, ink);
      oval(0.15, -1.99, 1.27, 1.19, cream);
      oval(1.6, 1.86, 0.5, 0.5, cream);
      c.restore();
    }
    eye(-0.1, -0.3, 1.02);
    eye(10.34, -0.71, 0.79);
    path("M-4 -4.4Q-2 -6 .4 -5.9", null, "#f2ad6f", 1.25);
    path("M9 -5.3Q11 -6.1 12.4 -5", null, "#edac67", 1);
    path("M4.7 3.9Q6.4 3 8.5 3.5Q9 4.6 7 5.55Q5.3 5.4 4.7 3.9", ink);
    path("M3.7 5.6Q4.9 7.4 7 5.4Q8 6.3 9 5.7", null, ink, 0.72);
    path("M-8 2L-6 1L-7 2.7M-10 1L-8 0L-9 1.9", gold);
    c.restore();
    c.restore();
  };
})();
