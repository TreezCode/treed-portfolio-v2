/* The simulation is independent of canvas, refresh rate and input device. */
(function (global) {
  "use strict";
  const names = ["Copper Row", "The High Waterworks", "The Moonspire"];
  const dt = 1 / 120,
    half = 14,
    height = 44;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const approach = (v, target, step) => v + clamp(target - v, -step, step);
  function district(zone) {
    const blocks = [],
      items = [],
      posts = [],
      walls = [],
      voids = [];
    const block = (kind, x, y, w, h, dx = 0, dy = 0, rate = 0) => {
      const b = {
        id: blocks.length,
        kind,
        x,
        y,
        w,
        h,
        X: x,
        Y: y,
        dx,
        dy,
        rate,
      };
      blocks.push(b);
      return b;
    };
    const tower = (x, y, w, h = 970) => block("tower", x, y, w, h);
    const ledge = (x, y, w) => block("ledge", x, y, w, 22);
    const lift = (x, y, w, dx, dy, rate) =>
      block("lift", x, y, w, 26, dx, dy, rate);
    const spring = (x, y, w = 100) => block("spring", x, y, w, 18);
    const item = (kind, x, y, dx = 0, dy = 0, speed = 0) =>
      items.push({ kind, x, y, X: x, Y: y, dx, dy, speed, hit: 0 });
    const star = (x, y) => item("star", x, y);
    const loop = (x, y) => item("ring", x, y);
    const bat = (x, y, dx = 0, dy = 0, speed = 1.8) =>
      item("owl", x, y, dx, dy, speed);
    const save = (x, y) => posts.push({ x, y });
    const chimney = (x, y, gap, rise) => {
      // A short walk-through arch beneath the left wall leaves a run-up on the right.
      tower(x - 132, y - rise - 95, 132, rise - 56);
      walls.push({ x, y, gap, rise });
    };
    let goal,
      start = { x: 116, y: 658 };
    if (zone === 0) {
      tower(-100, 658, 435);
      tower(462, 600, 342);
      tower(804, 635, 410);
      chimney(984, 635, 230, 430);
      tower(1214, 205, 336);
      star(624, 526);
      star(928, 49);
      save(1380, 205);
      tower(1960, 162, 242);
      lift(2300, 70, 152, 0, 57, 1.65);
      tower(2580, 92, 260);
      spring(2720, 74, 108);
      ledge(2528, -136, 128);
      star(2590, -204);
      tower(2965, -154, 355);
      goal = { x: 3160, y: -154 };
      voids.push([0, 780], [1220, 476], [2540, 310]);
    } else if (zone === 1) {
      tower(-100, 658, 460);
      lift(512, 572, 155, 64, -27, 1.7);
      tower(845, 514, 294);
      bat(973, 477, 81, 0, 1.8);
      star(600, 405);
      spring(1040, 496, 98);
      tower(1250, 281, 260);
      save(1368, 281);
      loop(1770, 194);
      star(1855, 81);
      tower(2090, 255, 448);
      chimney(2310, 255, 228, 500);
      tower(2538, -245, 247);
      bat(2424, 11, 0, 84, 1.55);
      ledge(2280, -370, 120);
      star(2316, -448);
      save(2670, -245);
      lift(2920, -285, 133, 0, 98, 1.6);
      bat(3133, -335, 43, 75, 1.8);
      tower(3310, -338, 350);
      goal = { x: 3502, y: -338 };
      voids.push([0, 825], [1256, 506], [2544, 22]);
    } else {
      tower(-100, 658, 363);
      tower(441, 573, 156);
      bat(465, 467, 35, 0, 2.35);
      spring(535, 555, 62);
      tower(768, 329, 318);
      star(604, 255);
      save(920, 329);
      loop(1330, 241);
      loop(1580, 223);
      star(1517, 133);
      tower(1850, 294, 302);
      tower(2152, 317, 404);
      chimney(2324, 317, 232, 601);
      bat(2438, 56, 0, 118, 1.85);
      tower(2556, -284, 243);
      save(2674, -284);
      lift(2935, -340, 147, 58, 53, 1.9);
      bat(3148, -383, 0, 94, 1.95);
      tower(3290, -355, 198);
      spring(3380, -373, 98);
      star(3245, -603);
      loop(3670, -628);
      tower(3920, -592, 405);
      goal = { x: 4134, y: -592 };
      voids.push([0, 819], [775, 567], [2562, -35], [3460, -173]);
    }
    return { zone, blocks, items, posts, walls, start, goal, voids };
  }
  function fresh(zone, layout) {
    const s = layout || district(zone);
    Object.assign(s, {
      time: 0,
      stars: 0,
      rescues: 0,
      cp: -1,
      finished: false,
      freeze: 0,
      events: [],
      checkpoint: s.start,
    });
    respawn(s);
    return s;
  }
  function respawn(s) {
    s.p = {
      x: s.checkpoint.x,
      y: s.checkpoint.y,
      vx: 0,
      vy: 0,
      face: 1,
      run: 0,
      ground: true,
      ride: -1,
      wall: 0,
      grip: 0,
      lastWall: 0,
      coyote: 0.1,
      dash: 0,
      charged: true,
      dashLock: 0,
      force: 0,
      impulse: 0,
      jbuffer: 0,
      dbuffer: 0,
      guard: 0.4,
      wind: 0,
      feather: !!s.story?.feather,
    };
  }
  function event(s, k, x, y, dir = 0) {
    s.events.push({ k, x, y, dir });
  }
  function retry(s) {
    if (s.freeze || s.finished) return;
    s.rescues++;
    event(s, "fall", s.p.x, s.p.y - 20);
    s.freeze = 0.29;
  }
  function tick(s, input) {
    if (s.finished) return;
    s.time += dt;
    if (s.freeze > 0) {
      s.freeze = Math.max(0, s.freeze - dt);
      if (!s.freeze) {
        respawn(s);
        event(s, "return", s.p.x, s.p.y);
      }
      return;
    }
    const p = s.p,
      dir = input.dir;
    for (const b of s.blocks)
      if (b.rate) {
        const k = Math.sin(s.time * b.rate);
        const tx = b.X + b.dx * k,
          ty = b.Y + b.dy * k;
        if (p.ride === b.id) {
          p.x += tx - b.x;
          p.y += ty - b.y;
        }
        b.x = tx;
        b.y = ty;
      }
    for (const i of s.items) {
      if (i.speed) {
        i.x = i.X + Math.sin(s.time * i.speed) * i.dx;
        i.y = i.Y + Math.sin(s.time * i.speed) * i.dy;
      }
      i.hit = Math.max(0, i.hit - dt);
    }
    for (const key of [
      "dashLock",
      "force",
      "guard",
      "grip",
      "coyote",
      "wind",
      "jbuffer",
      "dbuffer",
    ])
      p[key] = Math.max(0, p[key] - dt);
    if (p.ground) p.coyote = 0.105;
    if (input.jump) p.jbuffer = 0.135;
    if (input.dash) p.dbuffer = 0.135;
    if (p.jbuffer && (p.coyote || p.grip)) {
      const wallOnly = !p.coyote && p.grip > 0;
      if (wallOnly) {
        p.face = -p.lastWall;
        p.vx = p.face * 423;
        p.force = 0.26;
        p.impulse = 0.61;
        p.vy = -793;
        p.charged = true;
        event(s, "kick", p.x + p.lastWall * 14, p.y - 17, p.face);
      } else {
        p.vy = -720;
        p.impulse = 0;
        event(s, "jump", p.x, p.y);
      }
      p.jbuffer = p.coyote = p.dash = p.grip = p.wall = 0;
      p.ground = false;
      p.ride = -1;
    }
    // The feather gives one lift off the air. Wall kicks and ordinary jumps
    // still win ties, so the old chimney rhythm works with or without it.
    if (s.story?.feather && p.jbuffer && p.feather && !p.ground && !p.dash) {
      p.vy = -720;
      p.wind = 0.26;
      p.jbuffer = p.impulse = p.force = 0;
      p.feather = false;
      if (dir) p.vx = dir * Math.max(Math.abs(p.vx), 235);
      event(s, "wing", p.x, p.y);
    }
    if (p.dbuffer && p.charged && !p.dashLock && !p.dash) {
      if (dir && !p.force) p.face = dir;
      p.dash = 0.155;
      p.dashLock = 0.198;
      p.dbuffer = p.force = p.impulse = p.grip = p.coyote = 0;
      p.charged = false;
      p.vx = p.face * 1200;
      p.vy = -8;
      p.wall = 0;
      p.ground = false;
      p.ride = -1;
      event(s, "dash", p.x, p.y - 21, p.face);
    }
    const oldWall = p.wall;
    if (p.dash > 0) {
      p.dash = Math.max(0, p.dash - dt);
      if (!p.dash) p.vx = p.face * 450;
    } else {
      // Neutral wall kicks carry the courier to the opposing wall. Steering can brake them.
      p.impulse = Math.max(0, p.impulse - dt);
      if (!p.force) {
        if (dir) p.face = dir;
        if (!p.impulse || dir)
          p.vx = approach(
            p.vx,
            dir * 352,
            (dir ? (p.ground ? 3350 : 2270) : p.ground ? 3390 : 1420) * dt,
          );
      }
      p.vy = Math.min(
        935,
        p.vy +
          dt *
            (p.vy < -40 && !input.held && !p.impulse && !p.wind ? 3390 : 1820),
      );
      if (oldWall && p.vy > 0) p.vy = Math.min(p.vy, 102);
    }
    const oldX = p.x,
      oldY = p.y,
      wasGround = p.ground;
    p.wall = 0;
    p.x += p.vx * dt;
    for (const b of s.blocks) {
      if (
        b.kind !== "tower" ||
        b.y >= p.y - 0.01 ||
        b.y + b.h <= p.y - height + 0.01
      )
        continue;
      if (oldX + half <= b.x + 0.02 && p.x + half >= b.x - 0.01) {
        p.x = b.x - half;
        p.wall = 1;
      } else if (
        oldX - half >= b.x + b.w - 0.02 &&
        p.x - half <= b.x + b.w + 0.01
      ) {
        p.x = b.x + b.w + half;
        p.wall = -1;
      } else continue;
      p.vx = p.dash = p.force = p.impulse = 0;
    }
    if (p.wall) {
      if (!oldWall && !wasGround)
        event(s, "grip", p.x + p.wall * 14, p.y - 18, p.wall);
      p.grip = 0.128;
      p.lastWall = p.wall;
      p.charged = true;
    }
    p.x = clamp(p.x, 22, s.goal.x + 95);
    p.ground = false;
    p.ride = -1;
    p.y += p.vy * dt;
    for (const b of s.blocks) {
      if (p.x + half <= b.x + 0.001 || p.x - half >= b.x + b.w - 0.001)
        continue;
      const onSpring =
        b.kind === "spring" && p.ground && Math.abs(p.y - b.y - b.h) < 0.5;
      if (
        onSpring ||
        (p.vy >= 0 && oldY <= b.y + (b.rate ? 2 : 0.02) && p.y >= b.y)
      ) {
        if (b.kind === "spring") {
          p.y = b.y;
          p.vy = -1110;
          p.wind = 0.75;
          p.dash = p.impulse = p.grip = p.coyote = p.wall = p.jbuffer = 0;
          p.charged = true;
          p.ground = false;
          p.ride = -1;
          event(s, "spring", p.x, p.y);
        } else {
          if (!wasGround && p.vy > 130) event(s, "land", p.x, b.y);
          p.y = b.y;
          p.vy = 0;
          p.ground = true;
          p.ride = b.id;
          p.grip = p.wall = 0;
          p.charged = true;
          p.wind = p.impulse = 0;
        }
      } else if (
        b.kind === "tower" &&
        p.vy < 0 &&
        oldY - height >= b.y + b.h - 0.02 &&
        p.y - height <= b.y + b.h
      ) {
        p.y = b.y + b.h + height;
        p.vy = 0;
        p.wind = 0;
      }
    }
    if (p.wall && p.vy > 102) p.vy = 102;
    if (s.story?.feather && (p.ground || p.wall || p.wind > 0.7))
      p.feather = true;
    if (p.ground) p.run += Math.abs(p.x - oldX);
    for (const it of s.items) {
      if (it.hit) continue;
      const d = Math.hypot(p.x - it.x, p.y - 23 - it.y);
      if (it.kind === "star" && d < 41) {
        s.stars++;
        it.hit = Infinity;
        event(s, "star", it.x, it.y);
      }
      if (it.kind === "ring" && d < 82) {
        p.charged = true;
        // Finish a dash through the ring before applying any buffered second dash.
        p.dashLock = 0;
        it.hit = 0.8;
        if (!p.dash) p.vy = Math.min(p.vy, -128);
        else p.vy = -118;
        event(s, "ring", it.x, it.y);
      }
      if (it.kind === "owl" && d < 37) {
        if (p.dash || (p.vy >= 0 && p.y - 17 < it.y)) {
          if (!p.dash) {
            p.vy = -730;
            p.wind = 0.46;
          }
          p.charged = true;
          it.hit = 4.2;
          event(s, "bounce", it.x, it.y);
        } else if (!p.guard) {
          retry(s);
          return;
        }
      }
    }
    for (let i = 0; i < s.posts.length; i++) {
      const q = s.posts[i];
      if (i > s.cp && p.x >= q.x - 42 && p.y <= q.y + 6 && p.y > q.y - 530) {
        s.cp = i;
        s.checkpoint = q;
        event(s, "post", q.x, q.y - 62);
      }
    }
    let abyss = 0;
    for (const [x, y] of s.voids) if (p.x >= x) abyss = y;
    if (p.y > abyss + 65) {
      retry(s);
      return;
    }
    if (
      !s.story &&
      p.x > s.goal.x - 37 &&
      p.y <= s.goal.y + 10 &&
      p.y > s.goal.y - 225
    ) {
      s.finished = true;
      event(s, "finish", s.goal.x, s.goal.y - 80);
    }
  }
  // The rival competes under identical rules. Each line records the jump,
  // dash, reverse and coast inputs of a verified three-stone run, in ticks.
  const lines = [
    [
      [59, 166, 352, 582, 706, 868, 1036, 1130, 1420],
      [617, 745, 912, 1460],
      [
        [532, 655],
        [1236, 1310],
      ],
    ],
    [
      [91, 165, 500, 720, 1082, 1181, 1367, 1680],
      [210, 543, 572, 774, 1710],
      [[1016, 1172]],
      [
        [155, 183],
        [272, 306],
        [1426, 1647],
      ],
    ],
    [
      [55, 336, 658, 1010, 1108],
      [380, 412, 443, 1124, 1205, 1346, 1376],
      [[1205, 1206]],
    ],
  ];
  function sample(p) {
    return [
      Math.round(p.x),
      Math.round(p.y),
      Math.round(p.vx),
      Math.round(p.vy),
      p.face,
      p.dash ? 2 : p.ground ? 1 : 0,
      p.wall,
      Math.round(p.run),
    ];
  }
  function rival(zone) {
    const s = fresh(zone),
      path = [];
    const [jump, dash, left = [], coast = []] = lines[zone];
    const inside = (ranges, n) => ranges.some(([a, b]) => n >= a && n < b);
    for (let n = 0; n < 3600 && !s.finished && !s.freeze; n++) {
      const p = s.p;
      if (n % 4 === 0) path.push(sample(p));
      const dir = p.impulse || inside(coast, n) ? 0 : inside(left, n) ? -1 : 1;
      tick(s, {
        dir,
        jump: jump.includes(n) || (!!p.wall && p.vy > -130),
        held: jump.some((j) => n >= j && n < j + 57),
        dash: dash.includes(n),
      });
    }
    return { path, time: s.time, stars: s.stars, finished: s.finished };
  }
  global.RooftailGame = { tick, dt, fresh, retry, clamp, names, sample, rival };
})(typeof window !== "undefined" ? window : globalThis);
