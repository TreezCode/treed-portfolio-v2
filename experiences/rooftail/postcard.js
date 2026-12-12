// A print-sized souvenir. Everything is drawn offline from the game itself.
window.drawPostcard = function (canvas, book) {
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.lineJoin = c.lineCap = "round";
  const ink = "#271e40",
    paper = "#fff1cc",
    red = "#b04329",
    blue = "#20667b";
  const text = (str, x, y, font, col = ink, align = "left") => {
    c.font = font;
    c.fillStyle = col;
    c.textAlign = align;
    c.fillText(str, x, y);
  };
  function at(x, y, k, draw) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    draw();
    c.restore();
  }
  c.fillStyle = paper;
  c.fillRect(0, 0, 1080, 720);
  c.save();
  c.beginPath();
  c.rect(11, 11, 1058, 698);
  c.clip();
  for (let i = -740; i < 1100; i += 70) {
    for (const [dx, col] of [
      [0, blue],
      [34, red],
    ]) {
      c.fillStyle = col;
      const x = i + dx;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 20, 0);
      c.lineTo(x + 740, 720);
      c.lineTo(x + 720, 720);
      c.fill();
    }
  }
  c.restore();
  c.fillStyle = paper;
  c.fillRect(25, 25, 1030, 670);
  c.save();
  c.beginPath();
  c.rect(34, 34, 1012, 568);
  c.clip();
  drawLands(c, 2100, 110, 2.4, "dawn", true);
  const wash = c.createRadialGradient(168, 72, 12, 168, 72, 505);
  wash.addColorStop(0, "#291f4af2");
  wash.addColorStop(0.65, "#492348a4");
  wash.addColorStop(1, "#3a194100");
  c.fillStyle = wash;
  c.fillRect(0, 0, 1080, 610);
  at(753, 253, 1.03, () => drawWhale(c, 1.9, 3, true));
  at(632, 171, 1.54, () =>
    drawFox(
      c,
      {
        silk: Afterlight.inks[book.silk],
        face: -1,
        ground: true,
        vx: 0,
        vy: 0,
        run: 0,
        dash: 0,
      },
      1.9,
      true,
    ),
  );
  for (let i = 0; i < 3; i++)
    at(22 + 356 * i, 560, 1, () =>
      drawTerrain(
        c,
        { kind: "tower", id: i, w: 356, h: 200, x: i * 356, y: 560 },
        3,
        0,
        true,
      ),
    );
  at(211, 560, 1.06, () => drawHouse(c, 3, "post", true, true));
  at(900, 560, 1.04, () => drawHouse(c, 3, "mill", true, true));
  for (const [kind, x] of [
    ["tansy", 433],
    ["moss", 559],
    ["puck", 682],
  ])
    at(x, 560, 1.72, () => drawVillager(c, 3, kind, true));
  text(
    "G R E E T I N G S   F R O M",
    85,
    109,
    'bold 19px "Trebuchet MS",sans-serif',
    "#ffce85",
  );
  text("Lantern", 77, 207, "italic bold 94px Georgia,serif", paper);
  text("Row", 79, 296, "italic bold 97px Georgia,serif", paper);
  c.save();
  c.translate(970, 109);
  c.rotate(0.16);
  c.fillStyle = paper;
  c.fillRect(-48, -54, 96, 108);
  c.fillStyle = red;
  c.fillRect(-42, -48, 84, 96);
  c.strokeStyle = paper;
  c.lineWidth = 2;
  c.strokeRect(-38, -44, 76, 88);
  text("✦", 0, 12, "bold 55px Georgia,serif", paper, "center");
  text(
    "AIR MAIL",
    0,
    34,
    'bold 12px "Trebuchet MS",sans-serif',
    paper,
    "center",
  );
  c.restore();
  c.restore();
  text("Rooftail", 50, 661, "italic bold 42px Georgia,serif");
  text(
    "A F T E R L I G H T",
    243,
    655,
    'bold 16px "Trebuchet MS",sans-serif',
    red,
  );
  text("3 letters delivered", 449, 656, "italic bold 24px Georgia,serif");
  text(
    book.flightBest ? book.flightBest + " / 36 lights" : "Dawn restored",
    688,
    656,
    "italic bold 24px Georgia,serif",
  );
  text(
    "TREEHOUSE",
    1029,
    642,
    'bold 16px "Trebuchet MS",sans-serif',
    blue,
    "right",
  );
  text(
    "A R C A D E",
    1029,
    663,
    'bold 16px "Trebuchet MS",sans-serif',
    blue,
    "right",
  );
};
