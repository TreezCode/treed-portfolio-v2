(function (root) {
  "use strict";
  const { fresh, tick, retry } = root.RooftailGame;
  const names = {
    town: "Lantern Row",
    grotto: "The Drowned Line",
    orchard: "Cloud Orchard",
    crown: "The Last Belfry",
  };
  const people = ["Tansy", "Moss", "Puck"];
  const inks = ["#ffc644", "#35e0bb", "#b990ff", "#65f6ff"];
  const bells = [
    [845, 414],
    [191, 236],
    [835, 124],
  ];
  function blank() {
    return {
      version: 1,
      land: "town",
      stops: { town: -1 },
      talked: false,
      feather: false,
      phase: 0,
      delivered: 0,
      mail: 0,
      silk: -1,
      done: false,
      flightBest: 0,
    };
  }
  function read(raw) {
    const v = JSON.parse(raw);
    if (
      !v ||
      v.version !== 1 ||
      !Object.hasOwn(names, v.land) ||
      !v.stops ||
      typeof v.stops !== "object"
    )
      return blank();
    for (const key of ["phase", "delivered", "mail", "silk"])
      if (!Number.isInteger(v[key])) return blank();
    if (
      v.mail < 0 ||
      v.mail > 7 ||
      v.delivered < 0 ||
      (v.delivered & v.mail) !== v.delivered ||
      v.phase < 0 ||
      v.phase > 3 ||
      v.silk < -1 ||
      v.silk > 3
    )
      return blank();
    const stops = { town: -1 };
    for (const k of Object.keys(names))
      if (Number.isInteger(v.stops[k]) && v.stops[k] >= -1 && v.stops[k] <= 3)
        stops[k] = v.stops[k];
    if (!v.feather) {
      delete stops.orchard;
      delete stops.crown;
    }
    return {
      ...blank(),
      stops,
      land: Object.hasOwn(stops, v.land) ? v.land : "town",
      feather: v.feather === true,
      talked: v.talked === true,
      phase: v.phase,
      mail: v.mail,
      delivered: v.delivered,
      silk: v.silk,
      flightBest:
        Number.isInteger(v.flightBest) && v.flightBest > 0 && v.flightBest <= 36
          ? v.flightBest
          : 0,
      done: v.done === true && v.phase === 3,
    };
  }
  function enter(story, land, where = "saved") {
    const blocks = [],
      items = [],
      posts = [],
      walls = [],
      voids = [],
      things = [],
      mail = [];
    const block = (kind, x, y, w, h, dx = 0, dy = 0, rate = 0) =>
      blocks.push({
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
      });
    const tower = (x, y, w, h = 850) => block("tower", x, y, w, h);
    const ledge = (x, y, w) => block("ledge", x, y, w, 22);
    const lift = (x, y, w, dx, dy, rate) =>
      block("lift", x, y, w, 26, dx, dy, rate);
    const spring = (x, y, w) => block("spring", x, y, w, 18);
    const item = (kind, x, y, dx = 0, dy = 0, speed = 0) =>
      items.push({ kind, x, y, X: x, Y: y, dx, dy, speed, hit: 0 });
    const ring = (x, y) => item("ring", x, y);
    const owl = (x, y, dx, dy, rate = 1.8) => item("owl", x, y, dx, dy, rate);
    const post = (x, y) => posts.push({ x, y });
    const house = (kind, x, y) => things.push({ kind, x, y });
    const gate = (to, x, y) => things.push({ kind: "arch", to, x, y });
    const friend = (who, x, y) =>
      things.push({ kind: people[who].toLowerCase(), who, x, y });
    const letter = (id, x, y) => mail.push({ id, x, y });
    let width,
      zone,
      wind,
      start = { x: 110, y: 640 };
    if (land === "town") {
      width = 1690;
      zone = 0;
      tower(-25, 640, 560);
      tower(535, 640, 545);
      tower(1080, 640, 642);
      house("post", 279, 640);
      friend(0, 456, 640);
      house("tea", 659, 640);
      friend(1, 797, 640);
      house("mill", 1371, 640);
      friend(2, 1246, 640);
      ledge(942, 416, 212);
      gate("orchard", 1048, 416);
      ledge(91, 393, 175);
      letter(0, 166, 321);
      gate("grotto", 1563, 640);
      voids.push([0, 840]);
      if (where === "lift") start.x = 1136;
      if (where === "home" || story.done) start.x = 354;
    } else if (land === "grotto") {
      width = 3810;
      zone = 1;
      tower(-40, 640, 385);
      gate("town", 62, 640);
      start.x = 166;
      tower(462, 578, 356);
      tower(818, 616, 474);
      owl(731, 520, 55, 0, 1.5);
      tower(942, 112, 132, 353);
      walls.push({ x: 1074, y: 616, gap: 218, rise: 414 });
      tower(1292, 202, 296);
      post(1390, 202);
      ledge(903, 5, 149);
      letter(1, 964, -52);
      lift(1700, 126, 164, 23, 61, 1.74);
      tower(2020, 77, 391);
      post(2080, 77);
      ledge(2470, -140, 181);
      tower(2840, -208, 246);
      post(2920, -208);
      ring(3300, -297);
      tower(3534, -259, 324);
      gate("town", 3720, -259);
      voids.push([0, 810], [1300, 410], [2420, 247], [2838, 78]);
    } else if (land === "orchard") {
      zone = 0;
      width = 4240;
      start.x = 176;
      tower(-50, 640, 379);
      gate("town", 61, 640);
      tower(531, 455, 323);
      spring(729, 437, 114);
      tower(1090, 165, 262);
      post(1173, 165);
      ledge(891, 42, 95);
      letter(2, 939, -20);
      ring(1560, 90);
      ring(1824, 49);
      tower(2048, 61, 248);
      post(2137, 61);
      owl(2432, -187, 65, 57, 1.82);
      lift(2466, -94, 142, 0, 57, 1.84);
      tower(2752, -228, 266);
      post(2843, -228);
      wind = { x: 3117, y: -203, w: 190, h: 531 };
      tower(3283, -619, 240);
      ring(3767, -740);
      tower(4000, -644, 304);
      gate("crown", 4142, -644);
      voids.push(
        [0, 790],
        [544, 629],
        [1106, 377],
        [2055, 301],
        [2759, 100],
        [3289, -430],
      );
    } else {
      width = 1080;
      zone = 2;
      start = { x: 127, y: 513 };
      tower(-20, 513, 362);
      tower(342, 513, 396);
      tower(738, 513, 375);
      ledge(71, 320, 233);
      ledge(454, 399, 172);
      ledge(756, 243, 196);
      voids.push([0, 665]);
    }
    story.land = land;
    if (where === "start" || story.stops[land] === undefined)
      story.stops[land] = -1;
    const cp = story.stops[land];
    if (where === "saved" && posts[cp]) start = posts[cp];
    else story.stops[land] = -1;
    const s = fresh(zone, {
      zone,
      story,
      land,
      blocks,
      items,
      posts,
      walls,
      voids,
      things,
      mail,
      width,
      wind,
      start,
      goal: { x: width - 119, y: -800 },
    });
    s.cp = story.stops[land];
    s.p.silk = inks[story.silk];
    s.strikes = [];
    s.rumble = 2.7;
    s.entry = 0;
    s.victory = 0;
    if (land === "crown" && story.phase === 3)
      s.victory = story.done ? 5 : 0.01;
    return s;
  }
  function near(s) {
    if (!s.p.ground || s.freeze) return null;
    return (
      s.things
        .filter(
          (i) =>
            (i.kind === "arch" || i.who !== undefined) &&
            Math.abs(s.p.x - i.x) < 79 &&
            Math.abs(s.p.y - i.y) < 16,
        )
        .sort((a, b) => Math.abs(a.x - s.p.x) - Math.abs(b.x - s.p.x))[0] ||
      null
    );
  }
  function burst(s, k, x, y, dir = 0) {
    s.events.push({ k, x, y, dir });
  }
  function crown(s) {
    const { p, story } = s;
    if (story.phase >= 3) {
      const previous = s.victory;
      s.victory += 1 / 120;
      if (previous < 3.45 && s.victory >= 3.45 && !story.done)
        burst(s, "letter", 540, 282);
      return;
    }
    if (s.freeze) {
      s.strikes.length = 0;
      s.rumble = 2.45;
      return;
    }
    const [x, y] = bells[story.phase];
    if (p.dash > 0 && Math.hypot(p.x - x, p.y - 22 - y) < 57) {
      story.phase++;
      s.strikes.length = 0;
      s.rumble = 2.05;
      p.vy = -286;
      p.charged = true;
      p.feather = true;
      burst(s, "chime", x, y);
      if (story.phase === 3) s.victory = 0.01;
      return;
    }
    // A storm marks its strike before it lands. A dash passes through safely.
    s.rumble -= 1 / 120;
    if (s.rumble <= 0) {
      const target = Math.max(64, Math.min(1016, p.x));
      s.strikes.push({ x: target, age: 0 });
      if (story.phase === 2)
        s.strikes.push({
          x: target < 540 ? target + 255 : target - 255,
          age: -0.26,
        });
      s.rumble = [2.6, 2.2, 1.85][story.phase];
    }
    for (const bolt of s.strikes) {
      bolt.age += 1 / 120;
      if (
        bolt.age > 0.97 &&
        bolt.age < 1.2 &&
        Math.abs(p.x - bolt.x) < 39 &&
        !p.guard &&
        !p.dash
      )
        retry(s);
    }
    s.strikes = s.strikes.filter((b) => b.age < 1.5);
  }
  function step(s, input) {
    const v = s.story;
    tick(s, input);
    const p = s.p;
    p.silk = inks[v.silk];
    if (s.land === "crown") crown(s);
    if (s.freeze) return;
    if (s.cp !== v.stops[s.land]) {
      v.stops[s.land] = s.cp;
      burst(s, "save", p.x, p.y);
    }
    if (s.wind) {
      const w = s.wind;
      if (
        Math.abs(p.x - w.x) < w.w / 2 &&
        p.y < w.y + 68 &&
        p.y > w.y - w.h + 30 &&
        !p.dash
      ) {
        p.vy = -609;
        p.wind = 0.36;
        p.feather = true;
        p.charged = true;
      }
    }
    if (
      s.land === "grotto" &&
      !v.feather &&
      p.x >= 2150 &&
      p.x <= 2378 &&
      p.y < 146 &&
      p.y >= -245
    ) {
      v.feather = true;
      p.feather = true;
      burst(s, "feather", 2240, 6);
    }
    for (const m of s.mail) {
      const bit = 1 << m.id;
      if (!(v.mail & bit) && Math.hypot(p.x - m.x, p.y - 24 - m.y) < 43) {
        v.mail |= bit;
        burst(s, "mail", m.x, m.y, m.id);
      }
    }
  }
  root.Afterlight = {
    names,
    people,
    inks,
    bells,
    blank,
    read,
    enter,
    step,
    near,
  };
})(typeof window !== "undefined" ? window : globalThis);
