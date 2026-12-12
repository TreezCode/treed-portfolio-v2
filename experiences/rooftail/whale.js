/* Morrow swims around the origin. Stage counts the lit lanterns, nose to tail. */
(() => {
  "use strict";
  const { sin, PI, max, min, abs } = Math;
  const tau = 2 * PI;
  const ink = "#0c1838",
    bronze = "#ab5b30",
    gold = "#ffc46e",
    silk = "#fff1c9";
  const paths = new Map();
  const star = new Path2D(
    "M0 -1C.11 -.17 .14 -.15 .78 0C.14 .12 .1 .15 0 1Q-.09 .13 -.78 0Q-.09 -.1 0 -1Z",
  );
  const lights = [
    [-84, -29, 22],
    [-26, -16, 20],
    [26, -6, 16],
  ];
  const dust = [];
  // Stable markings keep their positions when animation is paused or resumed.
  let seed = 764;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 174; i++)
    dust.push([
      rand() * 411 - 246,
      rand() * 132 - 93,
      rand() ** 3 * 1.4 + 0.28,
      rand() * tau,
    ]);

  window.drawWhale = function drawWhale(c, t, stage = 0, still = false) {
    const waking = min(3, max(0, stage));
    const joy = waking / 3,
      free = waking >= 3;
    if (still) t = 1.8;
    const beat = t * 1.33,
      swing = beat - 0.65,
      beatY = sin(swing) * 15,
      tail = -34 + beatY;
    function shape(spec, fill, edge, w = 1) {
      let p = spec;
      if (typeof spec === "string") {
        if (!paths.has(spec)) paths.set(spec, new Path2D(spec));
        p = paths.get(spec);
      }
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (edge) {
        c.lineWidth = w;
        c.strokeStyle = edge;
        c.stroke(p);
      }
      return p;
    }
    function oval(x, y, a, b, fill, edge, w = 1, angle = 0) {
      c.beginPath();
      c.ellipse(x, y, a, b, angle, 0, tau);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (edge) {
        c.strokeStyle = edge;
        c.lineWidth = w;
        c.stroke();
      }
    }
    function dot(x, y, r, col) {
      oval(x, y, r, r, col);
    }
    function gleam(x, y, r, col, angle = 0) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(r, r);
      shape(star, col);
      c.restore();
    }
    function blend(x, y, dx, dy, colors) {
      const g = c.createLinearGradient(x, y, dx, dy);
      colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
      return g;
    }
    function glow(x, y, r, col) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col.slice(0, 7) + "00");
      dot(x, y, r, g);
    }
    c.save();
    c.lineJoin = c.lineCap = "round";
    // Far pectoral, crossing beneath the pleated throat.
    c.save();
    c.translate(-141, 42);
    c.rotate(0.14 * sin(beat + 0.9));
    shape("M-15 0Q-14 42 -48 67Q-11 70 20 43Q38 23 36 1Z", "#233459", ink, 3);
    shape("M-45 66Q-16 49 -10 27Q-7 35 -16 46L-9 43Q-18 57 -28 62Z", "#6fa3b6");
    shape("M-46 67Q-18 64 -4 54", null, "#ffd39b", 1.8);
    c.restore();
    // A small swept dorsal fin.
    c.save();
    c.translate(11, -46 + sin(swing) * 2);
    shape(
      "M-36 -5C-4 -2 -5 -22 39 -26Q28 -20 24 -8Q22 3 61 24L-30 17Z",
      "#2a4384",
      ink,
      2.5,
    );
    shape("M-22 -6Q10 -24 39 -26Q17 -21 13 -9L11 -13Q7 -5 -22 -6", "#92dbe7");
    shape("M-19 -9Q8 -24 39 -26", null, silk, 1.4);
    c.restore();
    // The peduncle curves continuously into a separately rotating pair of flukes.
    c.save();
    c.translate(169, tail);
    c.rotate(0.17 * sin(swing - 0.88));
    const flukes =
      "M-22 6C-15 -10 -14 -15 -30 -22Q-54 -30 -67 -60C-49 -48 -24 -59 -6 -41Q1 -35 5 -25C17 -44 40 -41 59 -41Q79 -42 92 -55Q87 -23 48 -15Q14 -8 7 11L-16 20Z";
    shape(
      flukes,
      blend(-30, -57, -31, 5, ["#42cee3", "#3876ac", "#243a70", "#162752"]),
      ink,
      3.3,
    );
    shape(
      "M-65 -58C-42 -44 -15 -63 4 -25Q-17 -46 -39 -44L-32 -41Q-55 -41 -65 -58M8 -27C25 -46 70 -32 90 -53Q81 -39 57 -34L63 -33Q24 -31 8 -27",
      free ? "#ecffdb" : "#9ff3f2",
    );
    shape(
      "M-54 -43Q-13 -34 -9 -18M15 -18Q36 -30 67 -30M22 -17Q56 -25 73 -35",
      null,
      "#7dcce4",
      1.35,
    );
    shape(
      "M-67 -60C-46 -47 -22 -62 2 -30M20 -37C41 -45 72 -34 92 -55",
      null,
      silk,
      1.75,
    );
    shape(
      "M3 12Q16 -8 48 -15Q72 -20 85 -38Q63 -25 40 -23C13 -20 14 -14 3 12",
      "#111e4a",
    );
    gleam(47, -30, 5.6, gold);
    gleam(-27, -37, 4.2, gold);
    c.restore();

    const top = `M-249 8C-253 -31 -217 -59 -173 -72C-128 -87 -65 -93 -5 -62C39 -42 72 ${-30 + beatY * 0.18} 108 ${-30 + beatY * 0.37}Q142 ${-28 + beatY * 0.64} 158 ${tail - 8}`;
    const body = new Path2D(
      top +
        `Q172 ${tail - 16} 180 ${tail + 3}C148 ${16 + beatY * 0.58} 79 ${24 + beatY * 0.21} 34 42Q-65 86 -147 73C-203 68 -232 42 -245 21Q-248 17 -246 14Q-250 12 -249 8Z`,
    );
    shape(
      body,
      blend(-110, -83, -90, 75, [
        free ? "#69e4e2" : "#57accc",
        "#365d99",
        "#213a78",
        "#192657",
        "#0d193f",
      ]),
      ink,
      3.75,
    );
    c.save();
    c.clip(body);
    shape(
      "M-247 2Q-212 -52 -131 -62Q-94 -72 -15 -57Q-46 -93 -136 -92Q-244 -71 -247 2",
      free ? "#a2f2ea" : "#70c9df",
    );
    shape(
      "M-229 -25Q-193 -67 -112 -74L-129 -71Q-100 -79 -67 -74Q-124 -95 -192 -72Q-229 -51 -229 -25",
      "#ade6f0",
    );
    shape(
      "M-248 9Q-199 -16 -179 -9Q-150 -35 -119 -11Q-96 17 -40 23Q-20 27 39 20Q94 14 140 -9L140 33L-40 89L-232 80Z",
      "#132353b8",
    );
    // Constellations on the brow and along the spine.
    for (const [x, y, r, phi] of dust) {
      const h = x > 36 ? beatY * ((x - 36) / 119) ** 1.5 : 0;
      if (x < -124 && y > -28) continue;
      dot(
        x,
        y + h,
        r * (0.9 + 0.16 * sin(t * 2.4 + phi)),
        r > 1.35 ? "#fff6ce" : "#b7e2fa9d",
      );
    }
    shape(
      "M-217 -21L-196 -40L-173 -34L-151 -56L-129 -49M-195 -40L-181 -55M-151 -56L-149 -70",
      null,
      "#ffe0a6b3",
      0.94,
    );
    for (const [x, y, r] of [
      [-217, -21, 6],
      [-196, -40, 4],
      [-173, -34, 9],
      [-151, -56, 5],
      [-129, -49, 3],
      [-181, -55, 2],
      [-149, -70, 2],
    ]) {
      glow(x, y, r * 2.1, "#ffba5173");
      gleam(x, y, r * (1 + sin(t * 2 + x) * 0.18), silk);
    }
    shape(
      new Path2D(
        `M-182 -16Q-64 -83 42 -27Q103 ${-1 + beatY * 0.4} 168 ${tail - 1}Q120 ${11 + beatY * 0.35} 55 6Q-74 -16 -182 -16`,
      ),
      "#17579255",
    );
    shape(
      new Path2D(
        `M48 -18C87 ${-5 + beatY * 0.33} 130 ${-12 + beatY * 0.68} 164 ${tail}Q127 ${1 + beatY * 0.57} 77 0`,
      ),
      null,
      "#9addf0",
      1.24,
    );
    for (const [x, y, r] of [
      [67, -12, 4],
      [86, -14, 7],
      [112, -17, 3.5],
      [126, -25, 2],
    ]) {
      gleam(x, y + (beatY * (x - 39)) / 136, r, gold);
    }
    const bottom = new Path2D(
      `M-253 9Q-212 24 -185 23C-133 21 -104 29 -67 40Q-11 60 48 30Q105 19 157 ${tail + 21}L174 54L-118 100L-248 71Z`,
    );
    shape(
      bottom,
      blend(-180, 14, -181, 82, ["#fff4d4", "#ffe0b2", "#c79ca7", "#6887ad"]),
    );
    c.save();
    c.clip(bottom);
    for (let i = 0; i < 10; i++) {
      const x = -243 + 13 * i;
      shape(
        new Path2D(`M${x} 12Q${x + 16} ${48 + i * 2.7} ${x + 82 + i * 5} 82`),
        null,
        "#965e706f",
        1.5,
      );
    }
    shape(
      "M-238 19Q-213 38 -168 36Q-118 34 -79 55Q-119 26 -158 28L-232 16Z",
      "#fff3d8",
    );
    c.restore();
    c.restore();
    shape(new Path2D(top), null, free ? "#d7fff1" : "#85e3ee", 3.2);
    shape(
      "M-247 -11Q-232 -56 -157 -76M-146 -79Q-81 -93 -25 -71",
      null,
      silk,
      2.65,
    );
    shape(
      new Path2D(
        `M179 ${tail + 3}C148 ${16 + beatY * 0.58} 79 ${24 + beatY * 0.21} 34 42Q-65 86 -147 73C-203 68 -232 42 -245 21`,
      ),
      null,
      ink,
      3,
    );
    // Lips turn up gradually as more of the old light returns.
    shape(
      new Path2D(
        `M-246 13Q-218 ${20 + joy * 4} -192 ${22 + joy * 2}Q-174 22 -166 ${26 - joy * 11}`,
      ),
      null,
      ink,
      3.7,
    );
    shape(
      new Path2D(
        `M-247 10Q-211 ${18 + joy * 3} -193 ${18 + joy * 2}Q-179 18 -172 ${20 - joy * 7}`,
      ),
      null,
      "#60a2b6",
      1.7,
    );
    shape("M-240 -6Q-231 -13 -226 -8Q-231 -6 -240 -6", ink);
    for (let i = 0; i < 7; i++)
      dot(
        -226 + 6.8 * i,
        2 + i * 0.83 + sin(i * 3.76) * 3.8,
        1.85 - i * 0.09,
        "#ffcc8b",
      );

    // A relaxed eyelid, slow gaze and warm iris reflected from the fox's scarf.
    c.save();
    c.translate(-149, -5);
    const blink = still ? 0 : max(0, 1 - abs(((t + 1.2) % 5.41) - 2.7) / 0.16);
    shape(
      new Path2D(
        `M-24 -15Q-11 ${-34 - joy * 5} 11 -20Q20 -14 24 -24Q26 -11 9 -15Q-9 -22 -24 -15`,
      ),
      "#92cae3",
    );
    shape("M-20 11Q-11 20 10 13Q-9 28 -20 11", "#5296c2");
    if (blink > 0.82) shape("M-17 -1Q-3 6 17 0", null, ink, 3.2);
    c.save();
    c.scale(1, (1 - blink * 0.97) * (0.81 + 0.19 * joy));
    if (blink > 0.82) c.globalAlpha = 0;
    oval(0, 0, 17, 15, ink);
    oval(-1, 0, 14, 13, "#fff4cf");
    c.save();
    c.translate(-4 + sin(t * 0.62) * 1.2, 1 + sin(t * 0.94) * 0.85);
    dot(0, 0, 11, blend(0, -9, 0, 11, ["#812c29", "#f99035", "#ffe88c"]));
    oval(-0.4, 0, 8.4, 9, ink);
    dot(-3, -5, 3.9, "#fffdf0");
    dot(4, 3, 1.9, "#fffbdc");
    c.restore();
    shape("M-18 -8Q-1 -24 23 -5L17 -2Q13 1 8 -5Q-6 -14 -18 -3Z", ink);
    c.restore();
    for (let i = 0; i < 3; i++)
      oval(12 + i * 6, 14 + i * 2, 1.4, 3.3, "#f3ad80", 0.6);
    c.restore();

    // A scalloped gilt harness carries three chart lanterns.
    shape(
      "M-107 -81Q-124 -24 -99 27M-58 -79Q-65 -22 -45 33M1 -57Q-3 -15 10 27M43 -39Q45 -10 53 15",
      null,
      "#162447",
      6,
    );
    shape(
      "M-107 -81Q-124 -24 -99 27M-58 -79Q-65 -22 -45 33M1 -57Q-3 -15 10 27M43 -39Q45 -10 53 15",
      null,
      "#dea05a",
      2.3,
    );
    const braid = "M-113 -47Q-93 -10 -60 -20Q-34 -4 4 -9Q24 7 53 -5";
    shape(braid, null, ink, 10);
    shape(braid, null, gold, 6);
    shape(braid, null, bronze, 2);
    shape("M-104 -29Q-87 26 -53 -3Q-25 38 7 2Q29 31 48 2", null, gold, 1.55);
    lights.forEach(([x, y, r], i) => {
      const lit = waking > i;
      c.save();
      c.translate(x, y);
      c.scale(r / 22, r / 22);
      c.rotate(0.04 * sin(beat + i));
      circleLamp(lit, i);
      c.restore();
    });
    function circleLamp(lit, i) {
      const gild = blend(-15, -14, 14, 18, [
        "#ffdb80",
        "#fff4ce",
        "#d07830",
        "#ffd98b",
      ]);
      for (let j = 0; j < 4; j++) {
        c.rotate(PI / 2);
        shape("M-9 -17L0 -29L9 -17Z", gild, ink, 1.8);
      }
      oval(0, 0, 22, 22, gild, ink, 2.5);
      oval(0, 0, 18, 18, lit ? "#d0671d" : "#142348", bronze, 1.6);
      oval(0, 0, 15, 15, null, lit ? "#fff999" : "#6592b1", 1);
      if (lit) {
        glow(0, 0, 64 + sin(t * 4 + i) * 5, "#ffae22df");
        dot(0, 0, 11, "#ffca4c");
        glow(0, 0, 25, "#fffedd");
        gleam(0, 0, 19 + sin(t * 3 + i) * 1.8, "white");
      } else {
        gleam(0, 0, 14, "#5681a6");
        gleam(0, 0, 9, "#142348");
      }
      gleam(-13, -15, 3.5, silk);
    }

    // Long near fin, with layers of luminous keratin and gold ink.
    c.save();
    c.translate(-90, 34);
    c.rotate(0.112 * sin(beat - 0.9) - joy * 0.077);
    const tip = 65 + 12 * sin(beat - 2.03);
    const fin = new Path2D(
      `M-14 0Q-4 38 41 54Q84 ${tip + 11} 146 ${tip}Q123 ${tip - 3} 82 30Q57 11 30 7Q2 -8 -14 0Z`,
    );
    shape(
      fin,
      blend(0, 2, -8, 62, ["#386db1", "#243a70", "#132449"]),
      ink,
      3.2,
    );
    shape(
      new Path2D(
        `M-12 -1Q1 14 33 17L26 14Q66 18 96 ${tip - 17}Q61 8 28 6Q0 -9 -12 -1`,
      ),
      "#639ec3",
    );
    shape(
      new Path2D(
        `M-11 4Q20 45 77 ${tip - 9}Q52 47 27 30Q98 ${tip + 4} 140 ${tip - 1}Q68 ${tip + 8} 37 51Q-1 34 -11 4`,
      ),
      free ? "#a3fff1" : "#9bcee8",
    );
    shape(
      new Path2D(`M47 20Q90 ${tip - 27} 126 ${tip - 3}Q85 ${tip - 13} 47 20`),
      silk,
    );
    shape(
      new Path2D(`M9 15Q20 32 52 39Q94 ${tip + 6} 146 ${tip}`),
      null,
      gold,
      1.7,
    );
    for (let k = 0; k < 5; k++)
      gleam(23 + k * 15, 20 + k * 5.8, k === 1 ? 6 : 3.4, silk);
    c.restore();
    // An orbit drawn across the upper back for a light rim over dark scenery.
    for (let i = 0; i < 8; i++) {
      const x = -202 + i * 32;
      const y = -99 + (i - 3) * (i - 3) * 2.94 + sin(x + beat) * 4;
      if (free) glow(x, y, 17, "#56fdf786");
      gleam(
        x,
        y,
        (i % 3 ? 2.8 : 6.3) * (1.25 + sin(t * 2 + i) * 0.4),
        free ? "#ecffdf" : gold,
      );
    }
    c.restore();
  };
})();
