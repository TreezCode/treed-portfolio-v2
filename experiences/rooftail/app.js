(function () {
  "use strict";
  const { fresh, tick, dt, retry, clamp, names } = RooftailGame;
  const el = (id) => document.getElementById(id);
  const canvas = document.querySelector("canvas"),
    c = canvas.getContext("2d", { alpha: false });
  const pausedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = matchMedia("(pointer:coarse)");
  const mixer = el("mixer");
  let soundMessage;
  const sound = window.createArcadeSound({
    tracks: window.rooftailScore,
    makeEffects: window.makeRooftailFoley,
    report(message) {
      clearTimeout(soundMessage);
      text("soundNotice", message);
      el("soundNotice").hidden = false;
      soundMessage = setTimeout(() => (el("soundNotice").hidden = true), 4200);
    },
    onChange(enabled) {
      const title = enabled ? "Mute sound" : "Turn sound on";
      el("sound").title = title;
      el("sound").querySelector("span").textContent = enabled
        ? "Sound on"
        : "Sound off";
      for (const button of [el("listen"), el("sound")])
        button.setAttribute("aria-pressed", String(enabled));
      text("listen", title);
    },
  });
  el("mix").onclick = el("pauseMix").onclick = () => mixer.showModal();
  el("sound").onclick = el("listen").onclick = () => {
    sound.enable(!sound.enabled);
    if (mode === "run") document.activeElement?.blur();
  };
  for (const [name, value] of Object.entries(sound.levels)) {
    const range = el(name + "Level");
    range.value = value;
    const show = () => {
      range.nextElementSibling.value = range.value + "%";
    };
    show();
    range.oninput = () => {
      show();
      sound.setLevel(name, range.value);
    };
  }
  if (window.rooftailScore.town) text("credit", "The Sky Post");
  else el("musicRow").hidden = true;
  const colors = {
    glide: "#fff59a",
    wing: "#ffed87",
    feather: "#fff796",
    chime: "#ffcd59",
    mail: "#ffd394",
    jump: "#fff1c4",
    grip: "#ffb254",
    dash: "#71fff9",
    kick: "#ffe6bd",
    ring: "#81fcff",
    star: "#ffda63",
    bounce: "#ff9e56",
    fall: "#ff8066",
    post: "#85ffe7",
    spring: "#ffbc32",
    return: "#fff3bd",
    finish: "#fff3bd",
  };
  function timeText(t) {
    const cs = Math.round(t * 100);
    return (
      Math.floor(cs / 6000) +
      ":" +
      String(Math.floor(cs / 100) % 60).padStart(2, "0") +
      "." +
      String(cs % 100).padStart(2, "0")
    );
  }
  const key = "treehouse:rooftail:1";
  const keys = new Set(),
    pointers = new Map();
  let s = fresh(0),
    cam = { x: 0, y: 212 },
    mode = "title",
    last = 0,
    clock = 0,
    acc = 0,
    finishDelay = 0,
    after = "title",
    record = [],
    ghost = [],
    frame = 0;
  let repaint = true;
  let fx = [],
    trail = [],
    j = false,
    d = false,
    noticeEnds = 0,
    visibleNote = "",
    replaying = false,
    shake = 0,
    ghostOn = true;
  let marks = [null, null, null],
    saved = true;
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(raw))
      for (let z = 0; z < 3; z++) {
        const item = raw[z];
        if (
          item &&
          Number.isFinite(item.time) &&
          item.time > 0 &&
          Number.isInteger(item.stars) &&
          item.stars >= 0 &&
          item.stars <= 3 &&
          Array.isArray(item.path) &&
          item.path.length <= 5400 &&
          item.path.every(
            (row) =>
              Array.isArray(row) &&
              row.length === 8 &&
              row.every(Number.isFinite),
          )
        )
          marks[z] = item;
      }
  } catch {
    saved = false;
  }
  function resize() {
    repaint = true;
    const scale = Math.max(
      1,
      Math.min(2, (canvas.clientWidth / 1080) * (window.devicePixelRatio || 1)),
    );
    canvas.width = Math.round(1080 * scale);
    canvas.height = Math.round(608 * scale);
    c.setTransform(canvas.width / 1080, 0, 0, canvas.height / 608, 0, 0);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  function text(id, value) {
    if (el(id).textContent !== value) el(id).textContent = value;
  }
  function inputReset() {
    keys.clear();
    pointers.clear();
    j = d = false;
    document
      .querySelectorAll(".held")
      .forEach((b) => b.classList.remove("held"));
  }
  function screen(next, newTrip = false) {
    repaint = true;
    mode = next;
    inputReset();
    el("game").dataset.screen = mode;
    el("game").dataset.flying = String(!!s.flight && mode !== "title");
    for (const [dir, icon, alt] of [
      ["left", "↑", "Climb"],
      ["right", "↓", "Dive"],
    ]) {
      const b = document.querySelector('[data-control="' + dir + '"]');
      b.textContent = s.flight ? icon : dir === "left" ? "‹" : "›";
      b.setAttribute(
        "aria-label",
        s.flight ? alt : dir === "left" ? "Left" : "Right",
      );
    }
    el("game").dataset.story = String(!!s.story && mode !== "title");
    const area =
      mode === "title"
        ? "town"
        : s.flight
          ? "flight"
          : s.story
            ? s.land
            : "race";
    if (mode === "run" && s.story) {
      for (const stop of document.querySelectorAll("[data-district]")) {
        const land = stop.dataset.district;
        stop.classList.toggle("lit", Object.hasOwn(s.story.stops, land));
        stop.classList.toggle("here", land === area);
      }
    }
    const cue =
      area === "crown" ? "race" : window.rooftailScore[area] ? area : "town";
    const landing = area === "flight" && s.arrived;
    const reading = area === "crown" && (mode === "ending" || mode === "chat");
    sound.setScene(area, landing ? "town" : cue, {
      paused: ["menu", "routes", "help"].includes(mode),
      musicTrim: reading
        ? 0.12
        : ["chat", "card", "atlas"].includes(mode)
          ? 0.52
          : 1,
      carry: landing,
      filtered: area === "grotto",
      entrance: newTrip && s.flight ? "wind" : null,
      restart: newTrip && s.flight,
    });
    if (area === "crown" || (mode === "atlas" && s.story?.done))
      sound.prepare("flight");
    el("journal").hidden = mode !== "run" || !s.story || !!s.flight;
    if (!s.story) {
      el("interact").hidden = el("wing").hidden = true;
    }
    el("intro").hidden = mode !== "title";
    el("hud").hidden = !["run", "finish"].includes(mode);
    el("pause").hidden = mode !== "run";
    el("touch").hidden =
      mode !== "run" || !(touch.matches || navigator.maxTouchPoints > 0);
    el("overlay").hidden = ![
      "menu",
      "help",
      "routes",
      "win",
      "atlas",
      "chat",
      "ending",
      "card",
    ].includes(mode);
    document.querySelector(".utility").inert = !el("overlay").hidden;
    if (mode === "run") document.activeElement?.blur();
  }
  function menu(next, kicker, title, copy, buttons) {
    screen(next);
    text("kicker", kicker);
    text("heading", title);
    el("detail").innerHTML = copy;
    el("overlay").scrollTop = 0;
    const row = el("options");
    row.replaceChildren();
    for (const [label, go, kind] of buttons) {
      const b = document.createElement("button");
      b.className = kind || "secondary";
      b.textContent = label;
      b.onclick = go;
      row.append(b);
    }
    row.firstChild.focus({ preventScroll: true });
  }
  const rivals = names.map((_, zone) => RooftailGame.rival(zone));
  let racing = false,
    waiting = false;
  function start(zone = 0, challenge = false) {
    racing = challenge;
    waiting = true;
    el("rival").hidden = !racing;
    text("rival", "Astra   " + timeText(rivals[zone].time));
    s = fresh(zone);
    cam = { x: 0, y: 216 };
    fx = [];
    trail = [];
    shake = 0;
    record = [];
    ghost = racing ? rivals[zone].path : marks[zone]?.path || [];
    replaying = (racing || ghostOn) && ghost.length > 0;
    acc = frame = finishDelay = 0;
    screen("run");
    text("place", "0" + (zone + 1) + "  /  " + names[zone]);
    noticeEnds = 0;
    visibleNote = "";
    drawStars();
    if (racing) note("Move to start the race", 1.0);
    else if (replaying) note("Racing your best run", 1.75);
    hud();
  }
  function drawStars() {
    el("stars").innerHTML = [0, 1, 2]
      .map((i) => '<i class="' + (s.stars > i ? "lit" : "") + '"></i>')
      .join("");
    el("stars").setAttribute("aria-label", s.stars + " of 3 sunstones");
  }
  function back() {
    if (after === "title") screen("title");
    else pause();
  }
  function pause() {
    if (s.story) return post.pause();
    menu(
      "menu",
      "District 0" + (s.zone + 1),
      names[s.zone],
      "<p>Time <strong>" +
        timeText(s.time) +
        "</strong> &nbsp; · &nbsp; Sunstones <strong>" +
        s.stars +
        "/3</strong></p>",
      [
        ["Resume", () => screen("run"), "action"],
        ["Restart district", () => start(s.zone, racing)],
        ["Districts", () => routes("menu", racing)],
        ["How to play", () => help("menu")],
        ["Title", () => screen("title")],
      ],
    );
  }
  function routes(origin, challenge = false) {
    after = origin;
    if (challenge) {
      menu(
        "routes",
        "Challenge  /  All three districts open",
        "Race Astra",
        "<p>Beat the blue fox to the lantern. The clock starts when you move. Pick up all three sunstones on a winning run for a crown.</p>" +
          rivals
            .map(
              (r, i) =>
                '<button class="route" data-race="' +
                i +
                '"><span><strong>0' +
                (i + 1) +
                "</strong> &nbsp; " +
                names[i] +
                "</span><span>" +
                (marks[i]?.crown ? "♛ &nbsp; " : "") +
                timeText(r.time) +
                " &nbsp; →</span></button>",
            )
            .join(""),
        [
          ["Back", back, "action"],
          ["Solo districts", () => routes(origin)],
        ],
      );
      document
        .querySelectorAll("[data-race]")
        .forEach(
          (b) => (b.onclick = () => start(Number(b.dataset.race), true)),
        );
      return;
    }
    menu(
      "routes",
      "Route book",
      "Pick a district",
      names
        .map((name, i) => {
          const best = marks[i];
          return (
            '<button class="route" data-zone="' +
            i +
            '"><span><strong>0' +
            (i + 1) +
            "</strong> &nbsp; " +
            name +
            "</span><span>" +
            (best
              ? "◆ " + best.stars + "/3 &nbsp; " + timeText(best.time)
              : ["Sunset", "Twilight", "Midnight"][i]) +
            " &nbsp; →</span></button>"
          );
        })
        .join(""),
      [
        ["Back", back, "action"],
        [
          "Best run ghost " + (ghostOn ? "on" : "off"),
          () => {
            ghostOn = !ghostOn;
            replaying = (racing || ghostOn) && !!ghost.length;
            routes(origin);
          },
        ],
      ],
    );
    document
      .querySelectorAll(".route")
      .forEach((b) => (b.onclick = () => start(Number(b.dataset.zone))));
  }
  function help(origin) {
    after = origin;
    const tips = touch.matches
      ? "Hold ‹ or › to run. Hold ↑ to jump higher. Tap » to dash."
      : "Run with A and D or the arrows. Hold Space to jump higher. Dash with X or Shift.";
    menu(
      "help",
      "Flight school",
      "How to play",
      "<p>" +
        tips +
        "</p><p><strong>Wall jump</strong> &nbsp; Jump against a wall. Let go of the directions and tap jump again each time you touch the opposite wall.</p><p><strong>Air dash</strong> &nbsp; Jump first. Dash near the top of your arc. Touch a roof, wall or blue ring to refill it.</p><p>Flags save a checkpoint. " +
        (touch.matches
          ? "Tap a name to talk or enter. Use the map button to travel."
          : "Press E to talk or enter. Press M for your map, letters and scarves.") +
        "</p>",
      [["Back", back, "action"]],
    );
  }
  function win() {
    const prev = marks[s.zone];
    const wonRace = racing && s.time < rivals[s.zone].time;
    const crown = wonRace && s.stars === 3;
    const best = !prev || prev.time > s.time,
      stars = Math.max(s.stars, prev?.stars || 0);
    marks[s.zone] = {
      stars,
      crown: crown || !!prev?.crown,
      time: best ? s.time : prev.time,
      path: best ? (record.length === 5400 ? [] : record) : prev.path,
    };
    try {
      localStorage.setItem(key, JSON.stringify(marks));
      saved = true;
    } catch {
      saved = false;
    }
    const total = marks.reduce((n, m) => n + (m?.stars || 0), 0),
      all = marks.every(Boolean);
    const buttons = [];
    if (racing) {
      menu(
        "win",
        "Astra   " + timeText(rivals[s.zone].time),
        crown ? "Crowned!" : wonRace ? "You beat Astra!" : "Lantern lit",
        "<p>Your time <strong>" +
          timeText(s.time) +
          "</strong> &nbsp; · &nbsp; " +
          s.stars +
          "/3 sunstones</p><p>" +
          (crown
            ? "Faster than Astra with every sunstone. The crown is yours."
            : wonRace
              ? "You beat the ghost. Bring all three sunstones home in time for a crown."
              : s.time === rivals[s.zone].time
                ? "A tie down to the last frame. Can you find a shortcut?"
                : "Astra finished " +
                  (s.time - rivals[s.zone].time).toFixed(2) +
                  " seconds ahead. Race the same route again or try a shortcut.") +
          "</p>",
        [
          ["Rematch", () => start(s.zone, true), "action"],
          ["Races", () => routes("title", true)],
          ["Title", () => screen("title")],
        ],
      );
      return;
    }
    if (s.zone < 2)
      buttons.push(["Next district →", () => start(s.zone + 1), "action"]);
    else if (!all)
      buttons.push([
        "Next district →",
        () => start(marks.findIndex((m) => !m)),
        "action",
      ]);
    buttons.push([
      marks[s.zone].path.length && ghostOn ? "Race your ghost" : "Run again",
      () => start(s.zone, racing),
      buttons.length ? "secondary" : "action",
    ]);
    buttons.push(
      ["Districts", () => routes("title")],
      ["Title", () => screen("title")],
    );
    const copy =
      "<p><strong>" +
      timeText(s.time) +
      "</strong> &nbsp; · &nbsp; " +
      s.stars +
      "/3 sunstones &nbsp; · &nbsp; " +
      s.rescues +
      " retries</p><p>" +
      (all
        ? "All three lanterns are burning. You’ve found " +
          total +
          " of 9 sunstones. "
        : [
            "The market lights are on. A wind rises over the aqueducts. ",
            "The waterworks wake. One last climb to the observatory. ",
            "The Moonspire glows above the city. ",
          ][s.zone]) +
      (best && prev ? "A new best time! " : "") +
      (!saved ? "This run is saved for this session only." : "") +
      "</p>";
    menu(
      "win",
      "Delivery complete",
      all ? "City of light" : names[s.zone] + " glows",
      copy,
      buttons,
    );
  }
  function note(msg, seconds = 1.35) {
    visibleNote = msg;
    noticeEnds = s.time + seconds;
  }
  function hud() {
    const { p, zone } = s;
    text("clock", timeText(s.time));
    el("charge").classList.toggle("empty", !p.charged);
    text("notice", s.time < noticeEnds ? visibleNote : "");
    if (s.story) return post.update(s);
    let hint = "";
    const go = touch.matches ? "‹ ›" : "A / D",
      up = touch.matches ? "↑" : "Space",
      boost = touch.matches ? "»" : "X";
    const wall = s.walls[0];
    if (
      p.x > wall.x - 28 &&
      p.x < wall.x + wall.gap + 17 &&
      p.y > wall.y - wall.rise + 8
    ) {
      hint =
        p.y > wall.y - 50
          ? "Jump against the right wall"
          : "Release directions · Tap " + up + " at each wall";
    } else if (s.freeze) {
      hint = "Back to the last flag";
    } else if (zone === 0) {
      if (p.x < 430) hint = go + "  Move     ·     Hold " + up + " to jump";
      else if (p.x < 954 && p.y > 455) hint = "Run through the arch";
      else if (p.x < 1550 && p.y < 298)
        hint = "Jump from the edge · " + boost + " to dash at the peak";
      else if (p.x > 1910 && p.x < 2480) hint = "Catch the moving roof";
      else if (p.x >= 2480 && p.x < 2800 && p.y > 50)
        hint = "Gold springs launch you up";
    } else if (zone === 1) {
      if (p.x < 968) hint = "Dash through owls or bounce on them";
      else if (p.x > 1200 && p.x < 1980)
        hint = "Dash through blue rings to dash again";
    } else if (p.x < 505) hint = "Watch the owl, then jump for the spring";
    else if (p.x > 848 && p.x < 1840) hint = "Chain dashes through both rings";
    else if (p.x >= 3230 && p.x < 3730)
      hint = "Spring up, dash through the ring, dash again";
    if (p.x > s.goal.x - 330) hint = "Reach the sky lantern";
    if (s.finished) hint = "";
    text("guide", hint);
  }
  function effects() {
    for (const { k, x, y, dir } of s.events) {
      sound.play(k);
      if (s.story) post.receive({ k, x, y, dir });
      const col = colors[k] || "#fff0c8";
      if (k === "return") {
        cam.x = clamp(s.p.x - 335, 0, s.goal.x - 859);
        cam.y = s.p.y - 422;
        if (s.story) storyCamera();
      }
      if (k === "post") note("Checkpoint");
      if (k === "ring") note("Dash ready", 0.62);
      if (k === "star") {
        note("Sunstone   " + s.stars + " / 3");
        drawStars();
      }
      if (k === "finish") {
        screen("finish");
        finishDelay = 1.4;
        note("Lantern lit");
      }
      if (pausedMotion.matches) continue;
      if (k === "glide" && dir === 2) note("Double light!", 0.52);
      if (k === "home" || k === "save" || k === "letter") continue;
      const large = [
        "glide",
        "mail",
        "chime",
        "feather",
        "wing",
        "star",
        "bounce",
        "post",
        "spring",
        "finish",
        "fall",
        "ring",
        "return",
      ].includes(k);
      if (large)
        fx.push({
          x,
          y,
          ring: k === "finish" ? 165 : 55,
          col,
          life: 1,
          rate: 2,
          vx: 0,
          vy: 0,
        });
      if (k === "spring" || k === "dash" || k === "bounce") shake = 3.25;
      for (
        let n = 0;
        n < (k === "finish" ? 68 : large ? 18 : k === "dash" ? 14 : 7);
        n++
      ) {
        const a = Math.random() * 6.283,
          r = (0.45 + Math.random() * 0.85) * (large ? 180 : 110);
        fx.push({
          x,
          y: y + (k === "dash" ? (Math.random() - 0.5) * 43 : 0),
          vx: k === "dash" ? -dir * r * 3 : r * Math.cos(a),
          vy:
            k === "dash"
              ? 0
              : large
                ? Math.sin(a) * r - 60
                : -Math.random() * r,
          size: (large ? 8 : 4) * (1 + Math.random()),
          col: n % 3 ? col : "#fffacb",
          life: 1,
          rate: (1 + Math.random()) * (large ? 1.74 : 3.8),
          streak: k === "dash" || k === "land",
        });
      }
    }
    s.events.length = 0;
  }
  function playback() {
    if (!replaying || !ghost.length) return null;
    const row = ghost[Math.floor(frame / 4)];
    if (!row) return null;
    const [x, y, vx, vy, face, pose, wall, run] = row;
    return {
      x,
      y,
      vx,
      vy,
      face,
      racing,
      ground: pose === 1,
      dash: pose === 2 ? 0.12 : 0,
      wall,
      run,
    };
  }
  function cycle(delta) {
    if (mode === "run") {
      if (waiting) {
        if (!(j || d || held("left") || held("right"))) return;
        waiting = false;
        if (racing) note("Go!", 0.68);
      }
      acc += delta;
      while (acc >= dt && mode === "run") {
        const p = s.p;
        if (!s.story && frame % 4 === 0 && record.length < 5400)
          record.push(RooftailGame.sample(p));
        const dir = Number(held("right")) - Number(held("left"));
        const stride = Math.floor(p.run / 48);
        const boost = s.boost;
        (s.flight ? MorrowFlight.step : s.story ? Afterlight.step : tick)(s, {
          dir,
          dive: held("dive"),
          held: held("jump"),
          jump: j,
          dash: d,
        });
        j = d = false;
        if (s.flight) {
          if (!boost && s.boost) sound.play("wind");
        } else if (
          p.ground &&
          !p.dash &&
          !s.freeze &&
          Math.abs(p.vx) > 60 &&
          stride !== Math.floor(p.run / 48) &&
          !s.events.some((e) => e.k === "land")
        )
          sound.play("step", 0.6 + 0.4 * Math.min(1, Math.abs(p.vx) / 352));
        if (p.dash && frame % 2 === 0 && !pausedMotion.matches)
          trail.push({ ...p, life: 1 });
        effects();
        frame++;
        acc -= dt;
      }
      hud();
    } else if (mode === "finish") {
      finishDelay -= delta;
      if (finishDelay <= 0) win();
    } else return;
    if (!s.freeze && !s.flight && s.land !== "crown") {
      const p = s.p;
      let target = s.story
        ? clamp(p.x - (s.land === "town" ? 464 : 355), 0, s.width - 1080)
        : clamp(p.x - 355, 0, s.goal.x - 859);
      const a = pausedMotion.matches ? 1 : 1 - Math.exp(-delta * 10);
      cam.x += a * (target - cam.x);
      let wanted = p.y - 402;
      if (!p.ground && !p.wall) wanted = clamp(cam.y, p.y - 453, p.y - 254);
      if (s.land === "town") wanted = Math.min(157, p.y - 222);
      if (p.wind && p.vy < 0) wanted = p.y - 349;
      cam.y += (wanted - cam.y) * (1 - Math.exp(-delta * (p.ground ? 5 : 10)));
      cam.y = clamp(cam.y, p.y - 493, p.y - 141);
    }
    shake *= Math.exp(-delta * 17);
    for (const e of fx) {
      e.life -= e.rate * delta;
      e.x += e.vx * delta;
      e.y += e.vy * delta;
      if (!e.streak) e.vy += delta * 446;
    }
    fx = fx.filter((e) => e.life > 0);
    for (const p of trail) p.life -= delta * 6.7;
    trail = trail.filter((p) => p.life > 0);
  }
  function loop(now) {
    const delta = clamp((now - last) * 0.001, 0, 0.06);
    last = now;
    const moving =
      mode === "finish" ||
      (mode === "run" && !waiting) ||
      (!pausedMotion.matches && (mode === "title" || mode === "run"));
    if (
      !document.hidden &&
      (moving || repaint || j || d || held("left") || held("right"))
    ) {
      repaint = false;
      if (["run", "title", "finish"].includes(mode)) clock += delta;
      cycle(delta);
      const pos = {
        x: Math.round(cam.x + shake * Math.sin(now)),
        y: Math.round(cam.y + shake * Math.cos(now)),
      };
      drawRooftail(
        c,
        s,
        pos,
        clock,
        pausedMotion.matches,
        playback(),
        fx,
        trail,
        mode === "title" ||
          (after === "title" && (mode === "help" || mode === "routes"))
          ? "title"
          : "run",
      );
    }
    requestAnimationFrame(loop);
  }

  const controls = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    KeyW: "jump",
    ArrowDown: "dive",
    KeyS: "dive",
    ArrowUp: "jump",
    Space: "jump",
    KeyZ: "jump",
    KeyX: "dash",
    ShiftLeft: "dash",
    ShiftRight: "dash",
    KeyK: "dash",
  };
  function held(action) {
    for (const key of keys) if (controls[key] === action) return true;
    for (const a of pointers.values()) if (a === action) return true;
    return false;
  }
  function press(action) {
    if (action === "jump") j = true;
    if (action === "dash") d = true;
  }
  function toggle() {
    if (mode === "run") pause();
    else if (mode === "card") post.map();
    else if (mode === "ending" && s.flight) el("options").firstChild.click();
    else if (["menu", "chat", "atlas", "ending"].includes(mode)) screen("run");
    else if (mode === "help" || mode === "routes") back();
    else if (mode === "win") screen("title");
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (el("game").requestFullscreen)
        await el("game").requestFullscreen();
      else el("full").hidden = true;
    } catch {
      el("full").hidden = true;
    }
  }
  document.addEventListener("fullscreenchange", () => {
    el("full").setAttribute(
      "aria-label",
      document.fullscreenElement ? "Exit fullscreen" : "Fullscreen",
    );
    resize();
  });
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || mixer.open) return;
    if (e.code === "Space" && document.activeElement?.matches("button, a"))
      return;
    const a = controls[e.code];
    if (mode === "run" && a) {
      e.preventDefault();
      if (!e.repeat) press(a);
      keys.add(e.code);
      return;
    }
    if (e.repeat) return;
    if (
      e.code === "KeyM" &&
      (mode === "atlas" || (mode === "run" && s.story && !s.flight))
    ) {
      if (mode === "atlas") screen("run");
      else post.map();
    } else if (
      (e.code === "KeyE" || e.code === "Enter") &&
      mode === "run" &&
      s.story &&
      !s.flight &&
      !document.activeElement?.matches("a,button")
    ) {
      e.preventDefault();
      post.interact();
    } else if (e.code === "KeyE" && mode === "chat")
      el("options").firstChild.click();
    else if (e.code === "Escape" || e.code === "KeyP") toggle();
    else if (e.code === "KeyF") fullscreen();
    else if (e.code === "KeyR" && mode === "run") {
      if (s.flight) post.fly();
      else if (racing) start(s.zone, true);
      else if (!waiting) {
        retry(s);
        effects();
      }
    } else if (
      mode === "title" &&
      ["Enter", "Space"].includes(e.code) &&
      !document.activeElement?.matches("a,button")
    ) {
      e.preventDefault();
      post.start();
    }
  });
  document.addEventListener("keyup", (e) => keys.delete(e.code));
  for (const b of document.querySelectorAll("[data-control]")) {
    const a = b.dataset.control;
    b.addEventListener("pointerdown", (e) => {
      if (mode !== "run") return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, a);
      press(a);
      b.classList.add("held");
    });
    function release(e) {
      pointers.delete(e.pointerId);
      if (!held(a)) b.classList.remove("held");
    }
    for (const name of ["pointerup", "lostpointercapture", "pointercancel"])
      b.addEventListener(name, release);
  }
  function suspend() {
    inputReset();
    if (mode === "run") pause();
  }
  window.addEventListener("blur", suspend);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) suspend();
    last = performance.now();
  });
  el("game").addEventListener("contextmenu", (e) => e.preventDefault());
  function storyCamera() {
    cam =
      s.flight || s.land === "crown"
        ? { x: 0, y: 0 }
        : {
            x: clamp(
              s.p.x - (s.land === "town" ? 464 : 355),
              0,
              s.width - 1080,
            ),
            y: s.land === "town" ? 157 : s.p.y - 402,
          };
  }
  function travel(world) {
    s = world;
    racing = waiting = replaying = false;
    ghost = [];
    record = [];
    fx = [];
    trail = [];
    shake = acc = frame = finishDelay = noticeEnds = 0;
    after = "menu";
    visibleNote = "";
    storyCamera();
    el("rival").hidden = true;
    el("stars").removeAttribute("aria-label");
    text("place", s.flight ? "The dawn flight" : Afterlight.names[s.land]);
    screen("run", true);
    hud();
  }
  const post = window.createPost({
    get: () => s,
    menu,
    screen,
    travel,
    notice: note,
    help,
    touch,
  });
  el("start").onclick = post.start;
  el("journal").onclick = post.map;
  el("interact").onclick = post.interact;
  el("race").onclick = () => routes("title", true);
  el("routes").onclick = () => routes("title");
  el("how").onclick = () => help("title");
  el("full").onclick = fullscreen;
  if (!document.fullscreenEnabled) el("full").hidden = true;
  el("pause").onclick = pause;
  screen("title");
  requestAnimationFrame(loop);
})();
