// A ride home. The collision point is Morrow's nose, which is also
// the pivot for the two attached characters.
(function (root) {
  "use strict";
  const { clamp, dt } = root.RooftailGame;
  const heights = [
    300, 211, 165, 259, 398, 453, 362, 220, 153, 266, 439, 356, 200, 295, 462,
    329, 173, 276,
  ];
  const nose = 378,
    length = 9020,
    windSpeed = 389;
  function launch(story) {
    const s = {
      story,
      land: "flight",
      flight: true,
      time: 0,
      dist: 0,
      freeze: 0,
      events: [],
      hits: 0,
      bonus: 0,
      chain: 0,
      lock: 0,
      boost: 0,
      arrived: false,
      p: {
        x: nose,
        y: 300,
        vy: 0,
        vx: 0,
        face: 1,
        ground: true,
        run: 0,
        dash: 0,
        wall: 0,
        charged: true,
        silk: root.Afterlight.inks[story.silk],
      },
      gates: heights.map((y, i) => ({
        x: 766 + 454 * i,
        y,
        passed: false,
        lit: 0,
      })),
    };
    return s;
  }
  function step(s, input) {
    if (s.arrived) return;
    const p = s.p;
    s.time += dt;
    const lift =
      Number(input.dive || input.dir === 1) -
      Number(input.held || input.dir === -1);
    p.vy += (lift * 355 - p.vy) * (1 - Math.exp(-dt * 10.8));
    p.y = clamp(p.y + dt * p.vy, 146, 470);
    if (p.y === 146 || p.y === 470) p.vy = 0;
    s.lock = Math.max(0, s.lock - dt);
    s.boost = Math.max(0, s.boost - dt);
    if (input.dash && !s.lock) {
      s.lock = 0.76;
      s.boost = 0.36;
    }
    p.charged = s.lock === 0;
    const speed = windSpeed + (s.boost > 0 ? 170 : 0);
    s.dist += speed * dt;
    for (const g of s.gates) {
      if (!g.passed && s.dist >= g.x) {
        g.passed = true;
        if (Math.abs(p.y - g.y) <= 63) {
          s.chain++;
          s.hits++;
          g.lit = s.boost > 0 ? 2 : 1;
          if (g.lit === 2) s.bonus++;
          s.events.push({ k: "glide", x: p.x, y: g.y, dir: g.lit });
        } else s.chain = 0;
      }
    }
    if (s.dist >= length) {
      s.arrived = true;
      s.events.push({ k: "home", x: p.x, y: p.y });
    }
  }
  root.MorrowFlight = { launch, step, nose, length, heights };
})(typeof window !== "undefined" ? window : globalThis);
