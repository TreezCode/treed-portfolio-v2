(function () {
  "use strict";
  let c,
    t = 0;
  const { cos, sin, PI, abs, max, min } = Math,
    tau = 2 * PI;
  const cream = "#fff2c7",
    ink = "#121731",
    gold = "#ffbd4d",
    red = "#ec442a",
    mint = "#83fff3";
  function line(x, y, x1, y1, color, width = 1) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x1, y1);
    c.stroke();
  }
  function circle(x, y, r, fill, col, w = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (col) {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke();
    }
  }
  function beam(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    circle(x, y, r, g);
  }
  function shape(d, fill, col, width) {
    const path = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (col) {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke(path);
    }
  }
  function gleam(x, y, size, col) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    shape(
      "M0 -1Q.086 -.1 .78 0Q.086 .1 0 1Q-.086 .1 -.78 0Q-.086 -.1 0 -1",
      col,
    );
    c.restore();
  }
  function charm(i) {
    c.save();
    c.translate(i.x, i.y + sin(t * 3.4 + i.x) * 4);
    beam(0, 0, 54, "#ffb41eba");
    circle(0, 0, 24, "#3a1b3544", "#ffe19194", 1.3);
    c.rotate(t * 0.54);
    for (let j = 0; j < 3; j++) {
      c.rotate(tau / 3);
      gleam(0, 24, 4, cream);
    }
    c.rotate(-t * 0.54);
    shape("M0 -23L10 -7L16 0L0 23L-16 0L-10 -7Z", gold, "#823b24", 2.3);
    shape("M0 -21L2 -4L14 0L0 21L-3 3L-14 0Z", "#fff59c", cream, 1.2);
    shape("M0 21L2 1L13 0Z", "#f0781e");
    gleam(0, 0, 13, "white");
    c.restore();
  }
  function ring(i) {
    c.save();
    c.translate(i.x, i.y + sin(t * 2) * 2);
    c.globalAlpha = i.hit ? 0.29 : 1;
    beam(0, 0, 79, "#43f7ff99");
    circle(0, 0, 43, "#123f6350", "#18495b", 7);
    circle(0, 0, 43, null, mint, 3.4);
    circle(0, 0, 36, null, "#c9fdffab", 1.8);
    for (let n = 0; n < 2; n++) {
      const x = sin(t * 4) * 3 + n * 13 - 13;
      line(x, -10, x + 8, 0, ink, 7);
      line(x, 10, x + 8, 0, ink, 7);
      line(x, -10, x + 8, 0, mint, 4);
      line(x, 10, x + 8, 0, mint, 4);
    }
    c.rotate(t * 2.8);
    for (let n = 0; n < 4; n++) {
      c.rotate(PI / 2);
      gleam(0, 43, 8, "white");
    }
    c.restore();
  }
  function owl(i) {
    c.save();
    c.translate(i.x, i.y);
    beam(0, 0, 47, "#ff684eaa");
    for (const a of [-1, 1]) {
      c.save();
      c.scale(a, 1);
      c.translate(13, 0);
      c.rotate(sin(t * 10) * 0.64);
      shape(
        "M0 -9Q18 -17 34 -25Q34 -11 27 -8L31 -9Q27 0 16 1L20 2Q10 9 0 9Z",
        "#331937",
        "#fb684a",
        2.4,
      );
      shape("M5 -5L25 -17L13 -6Z", "#d54557");
      c.restore();
    }
    shape(
      "M-21 -22L-6 -15Q0 -16 7 -15L21 -22L18 -6Q25 13 0 23Q-25 13 -18 -6Z",
      "#25152e",
      "#ff6944",
      2.6,
    );
    for (const a of [-1, 1]) {
      c.save();
      c.scale(a, 1);
      shape("M1 -3Q9 -7 15 -11Q15 7 4 5Z", "#ff8851");
      circle(8, -2, 4.2, "#fff096");
      circle(7, -2, 2, ink);
      c.restore();
    }
    shape("M-4 6L4 6L0 12Z", gold);
    c.restore();
  }
  function pennant(x, y, lit) {
    c.save();
    c.translate(x, y);
    line(0, 0, 0, -96, ink, 6);
    line(-1, 0, -1, -96, gold, 1.8);
    circle(0, -98, 6, lit ? mint : gold, ink, 2);
    if (lit) {
      beam(0, -96, 64, "#58ffe18f");
      gleam(0, -97, 16, cream);
    }
    const h = sin(t * 6) * 5;
    shape(
      "M0 -92Q18 -85 32 " +
        (-91 + h) +
        "L61 " +
        (-87 + h) +
        "L48 -75L60 " +
        (-64 + h) +
        "Q35 " +
        (-71 + h) +
        " 26 -64Q19 -61 0 -66Z",
      lit ? "#128a87" : red,
      ink,
      1.9,
    );
    gleam(17, -78, 10, cream);
    c.restore();
  }
  function beacon(goal, active) {
    c.save();
    c.translate(goal.x, goal.y);
    const lit = active ? mint : gold;
    beam(0, -100, 136, active ? "#63ffedce" : "#ffb7339f");
    for (const s of [-1, 1]) {
      line(0, -161, s * 46, -122, ink, 9);
      line(s * 42, -121, s * 34, -29, ink, 10);
      line(s * 42, -121, s * 34, -29, gold, 3);
      line(s * 24, -118, s * 19, -37, "#fcde9c", 1.4);
      line(s * 30, -18, s * 48, -2, ink, 11);
    }
    shape(
      "M-56 -118Q-14 -133 0 -164Q14 -133 56 -118L40 -111L-40 -111Z",
      "#283153",
      ink,
      3,
    );
    line(-54, -118, 54, -118, gold, 3);
    circle(0, -163, 6, lit, ink, 2);
    for (const [y, w] of [
      [-35, 44],
      [-21, 35],
      [-5, 53],
    ]) {
      line(-w, y, w, y, ink, 13);
      line(-w, y - 4, w, y - 4, gold, 2);
    }
    circle(0, -75, 32, "#35183588", lit, 2);
    beam(0, -75, 66, active ? "#88fffadb" : "#ffae27e3");
    gleam(0, -75, 25 + sin(t * 4) * 4, cream);
    for (let j = 0; j < 9; j++)
      gleam(
        sin(t * 0.7 + j * 1.78) * 59,
        -179 + cos(t + j * 5) * 30,
        2 + 2 * sin(t * 3 + j),
        cream,
      );
    c.restore();
  }
  function guidance(s) {
    for (const { x, y, gap, rise } of s.walls) {
      for (let i = 0; i < rise - 30; i += 53) {
        for (const a of [x - 8, x + gap + 8]) {
          if (a < x && i < 140) continue;
          line(a, y - i - 48, a, y - i - 12, "#ffbb50", 3);
        }
      }
      for (let i = 0; i < rise - 95; i += 97) {
        const u = x + gap * 0.5 + sin(i) * 10,
          v = y - i - 114 + sin(t * 3) * 4;
        c.save();
        c.translate(u, v);
        for (const [col, w] of [
          ["#3523388f", 9],
          ["#ffe6a9de", 4],
        ]) {
          line(-13, 5, 0, -6, col, w);
          line(13, 5, 0, -6, col, w);
        }
        c.restore();
      }
    }
  }
  function specks(camX, camY) {
    for (let i = 0; i < 39; i++) {
      let x =
        ((((i * 197 + 1080 * 5 - t * (15 + (i % 4) * 8) - camX * 0.51) % 1140) +
          1140) %
          1140) -
        30;
      let y =
        ((i * 71 + 1225 + cos(t * 0.8 + i * 5) * 16 - camY * 0.25) % 643) - 20;
      c.save();
      c.translate(x, y);
      c.rotate(i + sin(t + i));
      c.scale(1.5 + (i % 3), 0.35 + 0.8 * abs(sin(t * 2 + i)));
      circle(0, 0, 1.4, i % 5 ? "#ffefabc0" : "#d74428aa");
      c.restore();
    }
  }
  function vignette(title) {
    const g = c.createLinearGradient(0, 0, 0, 608);
    g.addColorStop(0, title ? "#0a102750" : "#080f2940");
    g.addColorStop(0.23, "#080f2900");
    g.addColorStop(0.74, "#090c2400");
    g.addColorStop(1, "#090c2473");
    c.fillStyle = g;
    c.fillRect(0, 0, 1080, 608);
  }
  // Render the ghost on its own layer so its blue ink never tints the player.
  const echo = document.createElement("canvas");
  echo.width = 215;
  echo.height = 170;
  const ec = echo.getContext("2d");
  function drawEcho(ghost, still) {
    ec.setTransform(1, 0, 0, 1, 0, 0);
    ec.clearRect(0, 0, 215, 170);
    ec.setTransform(1.5, 0, 0, 1.5, 108, 141);
    drawFox(ec, ghost, t, still);
    ec.globalCompositeOperation = "source-atop";
    ec.fillStyle = "#31deffd6";
    ec.fillRect(-80, -100, 160, 120);
    ec.globalCompositeOperation = "source-over";
    c.drawImage(echo, -72, -94, 215 / 1.5, 170 / 1.5);
  }
  function badge(x, y, text, fg = cream) {
    c.save();
    c.font = 'bold 14px "Trebuchet MS",sans-serif';
    c.textAlign = "center";
    const width = c.measureText(text).width + 24;
    c.fillStyle = "#0d1431ed";
    c.strokeStyle = "#ffedbc70";
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(x - width / 2, y - 14, width, 27, 10);
    c.fill();
    c.stroke();
    c.fillStyle = fg;
    c.fillText(text, x, y + 5);
    c.restore();
  }
  function mail(x, y, scale = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(0.13 * sin(t * 2.5 + x));
    c.scale(scale, scale);
    beam(0, 0, 51, "#ffaa41b8");
    shape("M-20 -14H20V14H-20Z", cream, ink, 2.8);
    shape("M-20 13L0 -3L20 13M-20 -13L0 3L20 -13", "#ffe0a2", "#a76230", 2);
    circle(0, 2, 5, "#e94629", "#ffe28e", 1.4);
    gleam(0, 2, 4, cream);
    for (let i = 0; i < 4; i++)
      gleam(
        cos(i * 1.57 + t) * 27,
        sin(i * 1.57 + t) * 26,
        3 + sin(t * 4 + i) * 2,
        cream,
      );
    c.restore();
  }
  function flight(s, still) {
    const { p, dist } = s;
    drawLands(c, dist * 0.35, 80, t, "dawn", still);
    drawFlyby(c, dist, t, still);
    const nose = MorrowFlight.nose;
    const place = (g) => nose + g.x - dist;
    function hoop(g, front) {
      const x = place(g);
      if (x < -86 || x > 1168) return;
      c.save();
      c.translate(x, g.y);
      const lit = g.lit;
      if (g.passed) c.globalAlpha = max(0, 1 - (dist - g.x) / 350);
      const fg = lit === 2 ? "#8ffff8" : cream;
      const radius = lit ? 78 : 70;
      const a = front ? -PI / 2 : PI / 2;
      for (const [w, col] of [
        [12, ink],
        [8, lit ? mint : "#ffaf31"],
        [2.5, fg],
      ]) {
        c.beginPath();
        c.ellipse(0, 0, 25, radius, 0, a, a + PI);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke();
      }
      if (front) {
        for (const k of [-1, 1]) {
          circle(0, k * radius, 11, lit ? mint : gold, ink, 2.5);
          beam(0, k * radius, 32, "#ffab44dd");
          gleam(0, k * radius, 10, "#fff8cb");
          for (let i = 1; i <= 3; i++) {
            const b = t * 2 + i * 2.09;
            gleam(cos(b) * 21, k * radius + sin(b) * 22, 3, cream);
          }
        }
      } else if (!g.passed) {
        beam(0, 0, 49, "#ffcf4ce3");
        gleam(0, 0, 21 + sin(t * 5) * 3, ink);
        gleam(0, 0, 16 + sin(t * 5) * 3, cream);
      }
      c.restore();
    }
    for (let i = 0; i < s.gates.length; i++) {
      const g = s.gates[i],
        n = s.gates[i + 1];
      if (n && place(n) > nose && place(g) < 1080) {
        for (let j = 1; j < 14; j++) {
          const k = j / 14;
          const x = place(g) + k * (n.x - g.x);
          if (x > nose + 15 && x < 1088) {
            const y = g.y + (n.y - g.y) * (1 - cos(PI * k)) * 0.5;
            circle(x, y, 3.5, "#69366da3");
            circle(x, y, 2.6, cream);
          }
        }
      }
      hoop(g, false);
    }
    c.save();
    c.translate(nose, p.y);
    c.rotate(p.vy * 0.00048);
    const surge = s.boost > 0;
    for (let i = 0; i < (surge ? 42 : 12); i++) {
      const f = (i * 0.819 + dist / 332) % 1,
        x = -200 - 207 * f,
        y = sin(i * 4.21) * 40 + sin(i + t * 4) * 5;
      line(
        x,
        y,
        x - 7 - (surge ? 54 : 8) * f,
        y,
        surge ? "#76ffffb5" : "#fffce87d",
        (i % 3) + 1,
      );
    }
    if (surge) beam(-122, 0, 185, "#79fff9d6");
    c.translate(-142, 0);
    c.save();
    c.scale(-0.57, 0.57);
    drawWhale(c, t, 3, still);
    c.restore();
    c.translate(67, -46);
    c.scale(0.92, 0.92);
    drawFox(c, p, t, still);
    c.restore();
    for (const g of s.gates) hoop(g, true);
    c.save();
    c.translate(365, 36);
    line(0, 0, 350, 0, "#141a349e", 8);
    line(0, 0, 350 * min(1, dist / MorrowFlight.length), 0, "#ffcf67", 4);
    gleam(350 * min(1, dist / MorrowFlight.length), 0, 10, cream);
    c.restore();
  }

  function layer(s, cam, still) {
    const land = s.land;
    if (land === "town") {
      if (s.story.done) {
        drawLands(c, cam.x, cam.y, t, "dawn", still);
        const a = still ? 0 : s.time;
        c.save();
        c.translate(
          664 - (((a * 52 + 465) % 1490) - 465) - cam.x * 0.25,
          133 + sin(a * 0.66) * 18 + (157 - cam.y) * 0.1,
        );
        c.scale(0.43, 0.43);
        drawWhale(c, t, 3, still);
        c.restore();
      } else drawSky(c, cam.x, cam.y, t, 2, still);
    } else if (land === "crown") {
      const sunrise = s.victory >= 1.35;
      drawLands(c, cam.x, cam.y, t, sunrise ? "dawn" : "crown", still);
      c.save();
      c.translate(509 + cos(t * 0.46) * 55, 164 + 14 * sin(t * 0.91));
      c.scale(0.92, 0.92);
      drawWhale(c, t, s.story.phase, still);
      c.restore();
      if (s.victory > 0 && s.victory < 2.65) {
        c.save();
        c.globalAlpha = still ? 0 : max(0, 1 - abs(1.35 - s.victory) / 0.88);
        c.fillStyle = "#ffedc8";
        c.fillRect(0, 0, 1080, 608);
        c.restore();
      }
      if (s.victory > 0 && !s.story.done) {
        const f = min(1, s.victory / 1.5);
        mail(
          s.p.x + (395 - s.p.x) * f,
          s.p.y - 45 + (165 - s.p.y) * f - sin(f * PI) * 87,
          0.85,
        );
      }
    } else drawLands(c, cam.x, cam.y, t, land, still);
  }
  function objects(s, cam, still) {
    const story = s.story;
    for (const o of s.things) {
      if (o.x < cam.x - 230 || o.x > cam.x + 1310) continue;
      c.save();
      c.translate(o.x, o.y);
      if (o.who !== undefined) {
        const has = story.mail & (1 << o.who),
          done = story.delivered & (1 << o.who);
        drawVillager(c, t, o.kind, still);
        if (has && !done) mail(0, -92 + sin(t * 2) * 4, 0.68);
        else if (o.x - cam.x > 45 && o.x - cam.x < 1035)
          badge(
            0,
            -93,
            Afterlight.people[o.who] + (done ? "  ✓" : ""),
            done ? mint : cream,
          );
      } else {
        const open = o.to !== "orchard" || story.feather;
        drawHouse(c, t, o.kind, o.kind === "arch" ? open : true, still);
        if (o.to && o.x - cam.x > -10 && o.x - cam.x < 1020)
          badge(
            max(85 - (o.x - cam.x), min(990 - (o.x - cam.x), 0)),
            -165,
            (open ? "" : "◇  ") + Afterlight.names[o.to],
            open ? mint : gold,
          );
      }
      c.restore();
    }
    for (const m of s.mail)
      if (!(story.mail & (1 << m.id))) mail(m.x, m.y + sin(t * 3 + m.x) * 6);
    if (s.land === "grotto" && !story.feather) {
      c.save();
      c.translate(2230, 3 + sin(t * 2) * 7);
      beam(0, 0, 112, "#ffaa27d4");
      circle(0, 0, 43, "#291c3c77", gold, 1.2);
      c.rotate(0.5 + 0.2 * cos(t * 2));
      shape(
        "M0 26 Q-19 11 -10 -11L-5 -8L-9 -17L-1 -36Q12 -27 15 -11L8 -4L15 -6Q16 10 0 26Z",
        gold,
        "#fff6cb",
        2,
      );
      line(0, 33, 1, -25, cream, 3);
      for (let i = 0; i < 5; i++) line(1, i * 6 - 6, 9, i * 6 - 14, cream, 1.3);
      c.restore();
      badge(2230, -68, "Morrow’s feather", gold);
    }
    if (s.wind) {
      const w = s.wind;
      const gr = c.createLinearGradient(w.x - 96, 0, w.x + 96, 0);
      ["#65f4ff00", "#85ffd888", "#f7ffee33", "#baffeb88", "#65f4ff00"].forEach(
        (color, i) => gr.addColorStop(i / 4, color),
      );
      c.fillStyle = gr;
      c.fillRect(w.x - 96, w.y - w.h, 192, w.h);
      for (let i = 0; i < 58; i++) {
        const a = (i * 0.632 + t * 0.58) % 1,
          x = w.x + sin(i * 43 + t) * 68,
          y = w.y - a * w.h;
        line(x, y, x + sin(t + i) * 10, y - 33, cream, 1.4);
        if (i % 7 === 0) {
          line(x - 7, y - 25, x, y - 33, cream, 2);
          line(x + 7, y - 25, x, y - 33, cream, 2);
        }
      }
    }
    if (s.land !== "crown") return;
    for (const bolt of s.strikes) {
      const { age, x } = bolt;
      if (age < 0) continue;
      c.save();
      c.translate(x, 0);
      c.globalAlpha = age > 1.2 ? max(0, (1.5 - age) / 0.3) : 1;
      c.fillStyle = age < 0.97 ? "#f04c5b3f" : "#ff535da9";
      c.fillRect(-38, 0, 76, 513);
      for (const a of [-38, 38]) line(a, 0, a, 513, "#ff7468", 2);
      if (age < 0.97) {
        const k = (age / 0.97) * 440;
        line(0, 513 - k, 0, 513, "#ff897575", 72);
        badge(0, 470, "!", cream);
      } else {
        for (let i = 0; i < 17; i++) {
          const x1 = sin(i * 18 + t * 9) * 17,
            x2 = sin((i + 1) * 18 + t * 9) * 17;
          line(x1, i * 31, x2, (i + 1) * 31, "#ff839a", 15);
          line(x1, i * 31, x2, (i + 1) * 31, cream, 6);
        }
      }
      c.restore();
    }
    for (const [i, [x, y]] of Afterlight.bells.entries()) {
      if (i > story.phase) continue;
      c.save();
      c.translate(x, y);
      if (i === story.phase) {
        beam(0, 0, 89, "#ffb025ed");
        circle(0, 0, 44 + 4 * sin(t * 4), "#0b183c77", gold, 2.2);
        circle(0, 0, 37, null, cream, 1);
        for (const a of [-1, 1]) {
          line(a * 58, -6, a * 52, 0, cream, 3);
          line(a * 58, 6, a * 52, 0, cream, 3);
        }
        c.rotate(sin(t * 3.6) * 0.15);
        circle(0, 19, 7, gold, ink, 2);
        circle(0, -22, 5, gold, ink, 2);
        shape(
          "M-24 15Q-16 7 -16 -5 Q-16 -20 0 -20Q16 -20 16 -5Q17 9 24 15Q0 22 -24 15Z",
          gold,
          ink,
          3,
        );
        line(-18, 11, 18, 11, cream, 3);
        gleam(0, -4, 10, "#fffdda");
      } else {
        beam(0, 0, 36, "#9bffe099");
        gleam(0, 0, 17, mint);
      }
      c.restore();
    }
  }

  // Frame the two characters together above the touch controls.
  const portrait = window.matchMedia("(orientation:portrait) and (max-width:900px)");
  window.drawRooftail = function (
    ctx,
    s,
    cam,
    time,
    still,
    ghost,
    fx,
    trail,
    mode,
  ) {
    c = ctx;
    t = still ? 0.45 : time;
    c.lineCap = c.lineJoin = "round";
    if (mode === "title") {
      const tall = portrait.matches;
      drawLands(c, 0, 200, t, "crown", still);
      c.save();
      c.translate(
        (tall ? 754 : 805) + cos(t * 0.34) * 19,
        (tall ? 188 : 213) + sin(t * 0.88) * 11,
      );
      const size = tall ? 0.76 : 0.89;
      c.scale(size, size);
      drawWhale(c, t, 2, still);
      c.restore();
      specks(0, 0);
      c.save();
      c.translate(tall ? 519 : 496, 492);
      c.scale(1.53, 1.53);
      drawTerrain(
        c,
        { x: 0, y: 0, w: 176, h: 210, kind: "tower", id: 75 },
        t,
        2,
        still,
      );
      c.restore();
      c.save();
      c.translate(tall ? 666 : 638, 493);
      c.scale(2.66, 2.66);
      drawFox(
        c,
        { face: 1, vx: 0, vy: 0, ground: true, run: 0, dash: 0, wall: 0 },
        t,
        still,
      );
      c.restore();
      if (tall) return;
      const g = c.createLinearGradient(0, 0, 745, 90);
      g.addColorStop(0, "#090f2ded");
      g.addColorStop(0.39, "#171433bc");
      g.addColorStop(0.66, "#1f142b72");
      g.addColorStop(1, "#16132100");
      c.fillStyle = g;
      c.fillRect(0, 0, 1080, 608);
      vignette(true);
      return;
    }
    if (s.flight) {
      flight(s, still);
      c.save();
    } else {
      if (s.story) layer(s, cam, still);
      else drawSky(c, cam.x, cam.y, t, s.zone, still);
      c.save();
      c.translate(-cam.x, -cam.y);
      for (const b of s.blocks) {
        if (
          b.x + b.w < cam.x - 80 ||
          b.x > cam.x + 1160 ||
          b.y > cam.y + 700 ||
          b.y + b.h + (b.w === 132 ? 151 : 0) < cam.y - 80
        )
          continue;
        c.save();
        c.translate(b.x, b.y);
        if (b.kind === "tower" && b.w === 132) drawArcade(c, b, s.zone);
        drawTerrain(c, b, t, s.zone, still);
        c.restore();
      }
      if (s.story) objects(s, cam, still);
      guidance(s);
      for (const i of s.items) {
        if (
          (i.hit && i.kind !== "ring") ||
          i.x < cam.x - 90 ||
          i.x > cam.x + 1170
        )
          continue;
        if (i.kind === "star") charm(i);
        else if (i.kind === "ring") ring(i);
        else owl(i);
      }
      s.posts.forEach((post, i) => pennant(post.x, post.y, s.cp >= i));
      if (!s.story && s.goal.x < cam.x + 1240) beacon(s.goal, s.finished);
      if (ghost) {
        const alpha = ghost.racing ? 0.62 : 0.31;
        c.save();
        c.translate(ghost.x, ghost.y);
        c.globalAlpha = alpha;
        beam(0, -23, 46, "#47ffffdf");
        drawEcho(ghost, still);
        c.restore();
        if (
          ghost.racing &&
          (abs(ghost.x - s.p.x) > 20 || abs(ghost.y - s.p.y) > 35)
        ) {
          const u = max(cam.x + 60, min(cam.x + 1020, ghost.x)),
            v = max(cam.y + 85, min(cam.y + 570, ghost.y - 79));
          c.save();
          c.translate(u, v);
          c.beginPath();
          c.roundRect(-37, -12, 74, 24, 12);
          c.fillStyle = ink;
          c.fill();
          c.font = "bold 14px Arial";
          c.textAlign = "center";
          c.fillStyle = mint;
          c.fillText(
            ghost.x > u ? "Astra ›" : ghost.x < u ? "‹ Astra" : "Astra",
            0,
            5,
          );
          c.restore();
        } else if (!ghost.racing) gleam(ghost.x, ghost.y - 62, 7, mint);
      }
      for (const p of trail) {
        c.save();
        c.translate(p.x, p.y);
        c.globalAlpha = 0.42 * p.life;
        drawFox(c, p, t, true);
        c.restore();
      }
      const p = s.p;
      if (!s.freeze) {
        if (p.ground) {
          c.save();
          c.translate(p.x, p.y - 1);
          c.scale(1, 0.23);
          circle(0, 0, 19, "#1211229f");
          c.restore();
        }
        c.save();
        c.translate(p.x, p.y);
        if (p.dash > 0) beam(0, -23, 62, "#5ffffcd9");
        if (s.story?.feather && p.feather && !p.ground) {
          beam(-p.face * 22, -32, 17, "#ffe680bf");
          gleam(-p.face * 22, -32, 8, cream);
        }
        drawFox(c, p, t, still);
        if (!p.charged && !p.ground)
          circle(-p.face * 8, -56, 3, "#20203d", cream, 1);
        c.restore();
      }
    }
    for (const e of fx) {
      c.save();
      c.globalAlpha = min(1, e.life * 2.8);
      if (e.ring)
        circle(e.x, e.y, (1 - e.life) * e.ring, null, e.col, 2.8 * e.life);
      else if (e.streak)
        line(
          e.x,
          e.y,
          e.x + e.vx * 0.085,
          e.y + e.vy * 0.085,
          e.col,
          e.size * e.life,
        );
      else gleam(e.x, e.y, e.size * e.life, e.col);
      c.restore();
    }
    c.restore();
    specks(cam.x, cam.y);
    vignette(false);
  };
})();
