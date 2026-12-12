// Postal route, map, dialogue and local adventure save.
window.createPost = function ({
  get,
  menu,
  screen,
  travel,
  notice,
  help,
  touch,
}) {
  const { enter, blank, read, near, people, names, inks } = Afterlight;
  const $ = (id) => document.getElementById(id);
  const id = "rooftail:afterlight:v1";
  let saved = true,
    book = blank(),
    begun = false;
  try {
    const raw = localStorage.getItem(id);
    if (raw) {
      book = read(raw);
      begun = true;
    }
  } catch {
    saved = false;
  }
  const portraits = ["tansy", "moss", "puck"];
  const roles = ["Postmistress", "Keeper of the kettle", "Airmail pilot"];
  const snippets = [
    "Dear Tansy, the rain came through the mail slot again. Please send a smaller cloud. Love, the night shift.",
    "Moss, I saved the first cup of tea you brewed me. It’s a little cold now. When do the trains start running again?",
    "Puck, I saw your red plane from the ground today. For a second, I thought the autumn leaves were flying home.",
  ];
  const thanks = [
    "From my old sorting crew! I’ll put a tiny roof over that slot. Have my Sunday scarf.",
    "That’s the last conductor’s handwriting. Wait here. I’m going to put the kettle on. Take this mint scarf.",
    "My little brother still watches for me. Tomorrow I’ll take the long way over his school. This lilac scarf is yours.",
  ];
  const bit = (i) => 1 << i;
  function count(mask) {
    return [1, 2, 4].filter((b) => mask & b).length;
  }
  function label() {
    $("start").innerHTML =
      (begun ? "Continue" : "Play adventure") + " <b>→</b>";
  }
  function save() {
    begun = true;
    label();
    try {
      localStorage.setItem(id, JSON.stringify(book));
      saved = true;
    } catch {
      saved = false;
    }
  }
  function go(land, where = "saved") {
    const s = enter(book, land, where);
    save();
    travel(s);
  }
  function start() {
    go(book.land);
  }
  function resume() {
    screen("run");
  }
  function fly() {
    travel(MorrowFlight.launch(book));
  }
  function boarding() {
    menu(
      "chat",
      "The dawn flight",
      "Climb aboard",
      "<p>Steer Morrow’s nose through the golden hoops. " +
        (touch.matches
          ? "Hold ↑ to climb or ↓ to dive. Tap »"
          : "Hold ↑ to climb or ↓ to dive. Press X") +
        " just before a hoop to score twice. You’ll reach home either way.</p>",
      [
        ["Take off", fly, "action"],
        ["Go straight home", () => go("town", "home")],
      ],
    );
  }
  function landed() {
    const s = get(),
      score = s.hits + s.bonus;
    const prize = book.flightBest < 30 && score >= 30;
    book.flightBest = Math.max(book.flightBest, score);
    if (prize) book.silk = 3;
    book.land = "town";
    save();
    menu(
      "ending",
      "Dawn flight   ·   Best " + book.flightBest + " / 36",
      score === 36
        ? "A perfect flight"
        : prize
          ? "A gift from Morrow"
          : "Welcome home",
      "<p>" +
        s.hits +
        " of 18 hoops   ·   " +
        s.bonus +
        " dash bonuses   ·   <strong>" +
        score +
        " / 36 lights</strong></p><p>" +
        (prize
          ? "Morrow has woven you a scarf from the northern lights. Wear it home."
          : book.flightBest >= 30
            ? "Every window in Lantern Row catches the light."
            : "Collect 30 lights in one flight to earn Morrow’s Aurora scarf. Fly again from the map whenever you like.") +
        "</p>",
      [
        ["Land in Lantern Row", () => go("town", "home"), "action"],
        ["Fly again", fly],
      ],
    );
  }
  function chat(i, body, actions, heading) {
    menu(
      "chat",
      roles[i],
      heading || people[i],
      '<canvas class="portrait" width="240" height="240" aria-hidden="true"></canvas><p>' +
        body +
        "</p>",
      actions || [["On my way", resume, "action"]],
    );
    const c = document.querySelector(".portrait").getContext("2d");
    c.translate(110, 218);
    c.scale(-2.68, 2.68);
    drawVillager(c, 0, portraits[i], true);
  }
  function meet(i) {
    if (book.mail & bit(i) && !(book.delivered & bit(i))) {
      chat(
        i,
        "“" + snippets[i] + "”",
        [
          [
            "Hand over the letter",
            () => {
              book.delivered |= bit(i);
              book.silk = i;
              save();
              get().p.silk = inks[i];
              chat(i, thanks[i], [
                ["Wear it", resume, "action"],
                ...(keepsake()
                  ? [["See your postcard", postcard]]
                  : [["Satchel", map]]),
              ]);
            },
            "action",
          ],
          ["Later", resume],
        ],
        "Mail for " + people[i],
      );
      return;
    }
    if (i === 0) {
      book.talked = true;
      save();
      chat(
        i,
        book.done
          ? "Would you look at that sky? Morrow flew right over the post office. Left a shadow the size of a Sunday."
          : book.feather
            ? "There’s a gate above the street, beyond Moss’s stall. Jump again in midair to reach it. Morrow is waiting beyond the orchard."
            : "Morrow carries the morning on his back. Three lamps have gone dark and he’s lost his way. Take this letter to him. First, find his feather in the old railway, past the windmill.",
        [
          [
            book.done
              ? "See you soon"
              : book.feather
                ? "Find the high gate"
                : "Take the letter",
            resume,
            "action",
          ],
          ["See map", map],
        ],
      );
    }
    if (i === 1)
      chat(
        i,
        book.done
          ? "Fresh tea tastes better in the sun. If you’re staying for a second cup, I could use a story from the road."
          : "The stairs to Cloud Orchard washed away. Morrow’s feather can get you up there. And if you see any old mail on the Drowned Line, bring it back. I miss the trains.",
      );
    if (i === 2)
      chat(
        i,
        book.done
          ? "That turn Morrow made over the rooftops! I’ve been trying to do that for years."
          : "In the old railway, jump into the right wall. Let go of the directions and jump again each time your paws touch stone. The blue rings refill your dash.",
      );
  }
  function interact() {
    const s = get(),
      o = near(s);
    if (!o) return;
    if (o.who !== undefined) {
      meet(o.who);
      return;
    }
    if (o.to === "grotto" && !book.talked) {
      book.talked = true;
      save();
      chat(
        0,
        "Just caught you! Morrow carries the morning on his back. His lamps have gone dark. Take this letter and find his feather on the Drowned Line.",
        [
          ["Take the letter", () => go("grotto", "start"), "action"],
          ["Stay here", resume],
        ],
      );
      return;
    }
    if (o.to === "orchard" && !book.feather) {
      notice("Find the feather on the Drowned Line");
      return;
    }
    if (o.to === "town")
      go("town", s.land === "grotto" && s.p.x > 1300 ? "lift" : "home");
    else go(o.to, "start");
  }
  function objective() {
    if (!book.talked && !book.feather)
      return "Visit Tansy at the post office in Lantern Row.";
    if (book.done)
      return book.delivered === 7
        ? "All three letters are home. There’s a postcard for you."
        : book.mail === 7
          ? "Deliver the letters to your friends in Lantern Row."
          : "Find the three stray letters and take them home.";
    if (book.land === "crown")
      return "Dash through each golden bell. Move out of the storm’s path.";
    if (book.land === "orchard") return "Follow the wind to the Last Belfry.";
    if (!book.feather)
      return book.land === "town"
        ? "Enter the arch past the windmill to find Morrow’s feather."
        : "Follow the old railway to Morrow’s feather.";
    return book.land === "town"
      ? "Double jump to the arch above Lantern Row."
      : "Return to Lantern Row and double jump to the high gate.";
  }
  function postcard() {
    menu(
      "card",
      "Special delivery",
      "A postcard from home",
      '<canvas class="card" width="2160" height="1440" aria-label="Your fox and Morrow flying over Lantern Row"></canvas>',
      [
        [
          "Save postcard",
          () => {
            const a = document.createElement("a");
            a.download = "Rooftail-Lantern-Row.png";
            a.href = document.querySelector(".card").toDataURL("image/png");
            a.click();
          },
          "action",
        ],
        ["Back to map", map],
      ],
    );
    drawPostcard(document.querySelector(".card"), book);
  }
  function keepsake() {
    return book.done && book.delivered === 7;
  }
  function map() {
    if (get().flight) {
      pause();
      return;
    }
    const lands = Object.keys(names);
    const buttons = lands
      .map((land, i) => {
        const visited = Object.hasOwn(book.stops, land);
        const status =
          land === book.land ? "Here" : visited ? "Travel" : "Uncharted";
        return (
          '<button class="stop ' +
          (land === book.land ? "here" : "") +
          '" data-land="' +
          land +
          '" ' +
          (!visited || land === book.land ? "disabled" : "") +
          '><span class="seal">' +
          ["⌂", "≈", "✿", "☾"][i] +
          "</span>" +
          names[land] +
          "<small>" +
          status +
          "</small></button>"
        );
      })
      .join("");
    const mail = people
      .map(
        (name, i) =>
          '<button class="stamp ' +
          (book.mail & bit(i) ? "" : "lost") +
          '" data-mail="' +
          i +
          '"><span>' +
          (book.delivered & bit(i) ? "✓" : book.mail & bit(i) ? "✉" : "◇") +
          "</span> " +
          name +
          "</button>",
      )
      .join("");
    menu(
      "atlas",
      "Courier’s log" + (saved ? "" : "   ·   Session only"),
      book.done ? "The morning route" : "The night route",
      "<p>" +
        objective() +
        '</p><div class="map">' +
        buttons +
        '</div><div class="stamps">Letters &nbsp; ' +
        mail +
        (keepsake()
          ? '<button class="stamp bonus" id="card">Postcard</button>'
          : "") +
        "</div>",
      [
        ["Back to game", resume, "action"],
        ["Scarves", wardrobe],
        ...(book.done ? [["Fly with Morrow", boarding]] : []),
        ["Title", () => screen("title")],
      ],
    );
    if (keepsake()) $("card").onclick = postcard;
    document
      .querySelectorAll("[data-land]")
      .forEach((b) => (b.onclick = () => go(b.dataset.land)));
    document.querySelectorAll("[data-mail]").forEach(
      (b) =>
        (b.onclick = () => {
          const i = Number(b.dataset.mail);
          if (!(book.mail & bit(i))) {
            const destination = ["town", "grotto", "orchard"][i];
            const clue = [
              "Look above the first roof in Lantern Row. Bring Morrow’s feather.",
              "Climb the chimney on the Drowned Line. Look back over your left shoulder from the first flag.",
              "Above the spring in Cloud Orchard, steer left before you reach the first flag.",
            ][i];
            const buttons = [["Back to map", map, "action"]];
            if (Object.hasOwn(book.stops, destination))
              buttons.push([
                "From route start",
                () => go(destination, "start"),
              ]);
            chat(i, clue, buttons, "A letter for " + people[i]);
            return;
          }
          chat(
            i,
            "“" + snippets[i] + "”",
            [["Back to map", map, "action"]],
            people[i] +
              (book.delivered & bit(i) ? " · Delivered" : " · In transit"),
          );
        }),
    );
  }
  function wardrobe() {
    const options = ["Poppy", "Honey", "Mint", "Lilac", "Aurora"]
      .map((name, j) => {
        const i = j - 1;
        return (
          '<button class="thread" data-silk="' +
          i +
          '" style="--dye:' +
          (inks[i] || "#ff4f28") +
          '" ' +
          ((
            i === 3
              ? book.flightBest < 30
              : i >= 0 && !(book.delivered & bit(i))
          )
            ? "disabled"
            : "") +
          ">" +
          name +
          (book.silk === i ? " ✓" : "") +
          "</button>"
        );
      })
      .join("");
    menu(
      "atlas",
      "The post office",
      "Your scarves",
      '<p>Deliver letters to earn scarves. Score 30 lights on the dawn flight to unlock Aurora.</p><div class="stamps dyes">' +
        options +
        "</div>",
      [
        ["Back to map", map],
        ["Wear scarf", resume, "action"],
      ],
    );
    document.querySelectorAll("[data-silk]").forEach(
      (b) =>
        (b.onclick = () => {
          book.silk = Number(b.dataset.silk);
          save();
          get().p.silk = inks[book.silk];
          wardrobe();
        }),
    );
  }
  function pause() {
    if (get().flight) {
      menu(
        "menu",
        "The dawn flight",
        "On the wing",
        "<p>Climb with ↑ and dive with ↓. Aim Morrow’s nose through the hoops. Dash just before a hoop to score twice.</p>",
        [
          ["Resume", resume, "action"],
          ["Retry flight", fly],
          ["Land in town", () => go("town", "home")],
        ],
      );
      return;
    }
    menu(
      "menu",
      saved
        ? "Progress saved in this browser"
        : "Progress kept for this session",
      names[book.land],
      "<p>" + objective() + "</p>",
      [
        ["Resume", resume, "action"],
        ["Map & letters", map],
        ["How to play", () => help("menu")],
        ["Title", () => screen("title")],
        [
          "New story",
          () => {
            menu(
              "menu",
              "Start over",
              "A fresh satchel",
              "<p>This resets your adventure, including letters and scarves. Race records stay in this browser.</p>",
              [
                ["Keep my story", pause, "action"],
                [
                  "Reset story",
                  () => {
                    book = blank();
                    start();
                  },
                ],
              ],
            );
          },
        ],
      ],
    );
  }
  function receive(e) {
    if (e.k === "home") {
      landed();
      return;
    }
    if (e.k === "save") save();
    if (e.k === "mail") {
      save();
      notice(
        "Letter for " + people[e.dir] + "   ·   " + count(book.mail) + " / 3",
        2,
      );
    }
    if (e.k === "feather") {
      save();
      menu(
        "chat",
        "New ability",
        "A second jump",
        "<p>A feather as light as a wish. Jump again near the top of your leap to climb higher. Try it on the ledge ahead.</p>",
        [["Try it", resume, "action"]],
      );
    }
    if (e.k === "chime") {
      save();
      notice(
        book.phase === 3
          ? "All three lamps are lit"
          : book.phase + " of 3 lamps lit",
      );
    }
    if (e.k === "letter") {
      book.done = true;
      save();
      menu(
        "ending",
        "A letter from Lantern Row",
        "Dear Morrow,",
        "<p>We left every window lit for you. Follow the little lights home. You’ve carried the morning for us all these years. Let us carry it for you today.</p><p><strong>With love, everyone down below</strong></p>",
        [
          ["Fly home", boarding, "action"],
          ["Stay for sunrise", resume],
        ],
      );
    }
  }
  function write(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }
  function hide(node, flag) {
    if (node.hidden !== flag) node.hidden = flag;
  }
  function update(s) {
    if (s.flight) {
      hide($("wing"), true);
      hide($("interact"), true);
      const status = s.hits + s.bonus + " / 36 lights";
      if ($("stars").textContent !== status) $("stars").textContent = status;
      const prompt =
        s.dist < 1550
          ? "↑ Climb   ·   ↓ Dive   ·   " +
            (touch.matches ? "»" : "X") +
            " Dash"
          : s.chain >= 3
            ? s.chain + " hoops in a row"
            : "";
      if ($("guide").textContent !== prompt) $("guide").textContent = prompt;
      return;
    }
    const p = s.p,
      o = near(s);
    let hint = "";
    const space = touch.matches ? "↑" : "Space",
      x = touch.matches ? "»" : "X";

    if (s.land === "town") {
      if (book.done && p.x >= 385)
        hint = keepsake()
          ? "Open the map for your postcard"
          : "Choose a name on the map for a clue";
      else if (p.x < 385)
        hint = keepsake()
          ? "Open the map for your postcard"
          : book.done
            ? "Morning has come to Lantern Row"
            : book.feather
              ? "Check the roofs for lost mail"
              : "Visit Tansy at the post office  →";
      else if (p.x < 1170 && p.y < 588 && !book.feather)
        hint = "Find the feather on the Drowned Line  →";
      else if (p.x < 1170 && book.feather)
        hint = "Jump again in the air to reach the high gate";
      else hint = "The Drowned Line  →";
    } else if (s.land === "grotto") {
      if (p.x < 758)
        hint = "Hold " + space + " to jump · Dash through owls with " + x;
      else if (p.x < 1040) hint = "Run under the arch";
      else if (p.x < 1292 && p.y > 185)
        hint = "Let go of directions · Jump at each wall";
      else if (p.x < 2100)
        hint = book.feather
          ? "Ride the moving platform"
          : "Find the golden feather  →";
      else if (p.x < 2500)
        hint = "Tap " + space + " again near the top of your jump";
      else if (p.x >= 2770 && p.x < 3480)
        hint = "Jump, then dash through the blue ring";
      else if (p.x > 3500) hint = "Take the shortcut back to town";
    } else if (s.land === "orchard") {
      if (p.x < 540) hint = "Double jump across the valley";
      else if (p.x < 1060) hint = "Spring up, then jump again";
      else if (p.x < 1900) hint = "Chain dashes through the rings";
      else if (p.x < 2620) hint = "Dash through the owl or bounce on its back";
      else if (p.x < 3210) hint = "Ride the wind column straight up";
      else hint = "The Last Belfry  →";
    } else if (!s.victory)
      hint = "Dash through the gold bell · Dodge the storm";
    else if (book.done) hint = "Open the map to fly home";
    const action = $("interact");
    hide(action, !o);
    if (o)
      write(
        action,
        (touch.matches ? "" : "E   ·   ") +
          (o.who !== undefined
            ? "Talk to " + people[o.who]
            : "Enter " + names[o.to]),
      );
    hide($("wing"), !book.feather);
    $("wing").classList.toggle("empty", !p.feather);
    write($("guide"), o ? "" : s.freeze ? "Back to safety" : hint);
    const status =
      s.land === "crown"
        ? "Lamps   " + book.phase + " / 3"
        : "Letters   " + count(book.mail) + " / 3";
    if ($("stars").textContent !== status) $("stars").textContent = status;
  }
  label();
  return { fly, interact, update, map, start, pause, receive };
};
