// Agent Module: Akshay Khanna
// Lazy but occasionally brilliant; notices overlooked details.

export const ANIMATION_STATES = [
  "idle",
  "walking",
  "talking",
  "sleeping",
  "laughing",
  "thinking",
  "personal",
];

export function drawSprite(ctx, agent, isKing, time) {
  const x = Math.round(agent.x);
  const y = Math.round(agent.y);
  const dir = agent.facing || 1;
  const st = agent.state;
  const p = agent.palette;

  ctx.save();
  ctx.translate(x, y);

  if (st === "sleeping") {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(-10, -2, 20, 4);
    ctx.fillStyle = p.primary;
    ctx.fillRect(-9, -7, 13, 6);
    ctx.fillStyle = p.skin;
    ctx.fillRect(4, -8, 6, 6);
    ctx.fillStyle = p.hair;
    ctx.fillRect(6, -9, 5, 3);
    const zOff = (time * 9) % 14;
    ctx.fillStyle = "#e8e0cf";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("z", 8, -11 - zOff * 0.5);
    ctx.fillText("Z", 12, -16 - zOff);
    ctx.restore();
    return;
  }

  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(-7, -2, 14, 4);

  const bob =
    st === "walking" ? Math.round(Math.abs(Math.sin(time * 7)) * 1.5) :
    st === "laughing" ? Math.round(Math.abs(Math.sin(time * 12)) * 2) :
    0;
  const legSwing = st === "walking" ? Math.round(Math.sin(time * 7) * 2) : 0;

  ctx.translate(0, -bob);
  ctx.scale(dir, 1);

  // Legs
  ctx.fillStyle = p.secondary;
  ctx.fillRect(-4 + legSwing, -6, 3, 6);
  ctx.fillRect(1 - legSwing, -6, 3, 6);

  // Cozy oversized cloak/sweater
  ctx.fillStyle = p.primary;
  ctx.fillRect(-5, -15, 10, 10);
  ctx.fillStyle = "#4f547a";
  ctx.fillRect(-3, -14, 6, 2);

  // Arms / book prop when lounging & reading
  if (st === "personal") {
    ctx.fillStyle = "#efe6d5";
    ctx.fillRect(2, -13, 6, 5);
    ctx.fillStyle = "#a67546";
    ctx.fillRect(1, -14, 2, 7);
    ctx.fillRect(7, -14, 2, 7);
  } else {
    ctx.fillStyle = p.primary;
    ctx.fillRect(-6, -14 - legSwing * 0.3, 2, 7);
    ctx.fillRect(4, -14 + legSwing * 0.3, 2, 7);
  }

  // Head
  ctx.fillStyle = p.skin;
  ctx.fillRect(-4, -23, 8, 8);

  // Slightly messy hair
  ctx.fillStyle = p.hair;
  ctx.fillRect(-5, -25, 10, 4);
  ctx.fillRect(-5, -22, 2, 3);

  // Glasses + sleepy/sharp eyes
  ctx.fillStyle = "#d9d7f0";
  ctx.fillRect(-3, -20, 3, 2);
  ctx.fillRect(1, -20, 3, 2);
  ctx.fillStyle = "#171412";
  if (st === "laughing") {
    ctx.fillRect(-2, -19, 1, 1);
    ctx.fillRect(2, -19, 1, 1);
  } else {
    ctx.fillRect(-2, -19, 2, 1);
    ctx.fillRect(2, -19, 2, 1);
  }
  if (st === "talking" && Math.sin(time * 14) > 0.1) {
    ctx.fillStyle = "#5c261f";
    ctx.fillRect(0, -17, 2, 1);
  }

  if (isKing) {
    ctx.fillStyle = "#f2c95e";
    ctx.fillRect(-4, -28, 8, 3);
    ctx.fillRect(-4, -30, 2, 2);
    ctx.fillRect(-1, -31, 2, 3);
    ctx.fillRect(2, -30, 2, 2);
  }

  ctx.restore();

  // Lightbulb glint when spotting an overlooked detail!
  if (st === "thinking") {
    ctx.fillStyle = Math.sin(time * 8) > 0.4 ? "#ffe066" : "#f0e6d2";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(Math.sin(time * 8) > 0.4 ? "!" : "...", x, y - (isKing ? 34 : 29));
  }
}

export function createAkshay(env) {
  const spawn = env.getRoomCenter("library");

  return {
    id: "akshay",
    name: "Akshay Khanna",
    shortName: "Akshay",
    role: "Observer",
    homeRoomId: "bedroom_akshay",
    currentRoomId: "library",
    x: spawn.x,
    y: spawn.y,
    targetX: spawn.x,
    targetY: spawn.y,
    path: [],
    facing: 1,
    palette: { primary: "#8c92c4", secondary: "#333447", skin: "#c99870", hair: "#241d1a" },
    personality: {
      traits: ["lazy", "perceptive", "brilliant", "dry-witted"],
      summary: "Conserves energy, yet catches the subtle overlooked flaw that solves the crisis.",
      speechStyle: "Relaxed, slightly sleepy, unexpectedly razor-sharp.",
      personalActivity: "lounging_reading",
      preferredRooms: ["library", "bedroom_akshay", "dining_hall", "courtyard"],
      talkativeness: 0.48,
    },
    needs: { energy: 64, hunger: 75, social: 65, focus: 82 },
    mood: "Relaxed",
    state: "idle",
    stateTimer: 0,
    activityCooldown: 0,
    speechText: "",
    speechTimer: 0,
    currentGoal: null,
    sampleLines: [
      "Wait... nobody checked the valve behind the bookshelf.",
      "I'm conserving energy for when it actually matters.",
      "That's a neat plan. Also, the hinge is upside down.",
      "Just flip the spare breaker on the left wall.",
      "Fine, I'll get up—only because that leak annoys me.",
    ],

    draw(ctx, isKing, time) {
      drawSprite(ctx, this, isKing, time);
    },

    decide(world) {
      if (this.needs.energy < 42) return { type: "sleep", roomId: this.homeRoomId, label: "napping" };
      if (this.needs.hunger < 32 && world.resources.food > 8) return { type: "eat", roomId: "dining_hall", label: "snacking" };
      // Brilliant insight during crises!
      if (world.weather.powerOutage || world.resources.power < 42 || world.resources.water < 42 || world.resources.food < 40) {
        if (Math.random() < 0.65) {
          return { type: "think", roomId: "library", label: "spotting an overlooked shortcut", action: "clever_insight" };
        }
      }
      if (Math.random() < 0.55) {
        return { type: "personal", roomId: "library", label: "reading leisurely", action: "read_clue" };
      }
      return { type: "wander", roomId: this.pickRoom(["dining_hall", "workshop", "courtyard", "garden"]), label: "strolling slowly" };
    },

    pickRoom(list) {
      return list[Math.floor(Math.random() * list.length)];
    },

    onActionComplete(action, world) {
      if (action === "clever_insight") {
        world.resources.power = Math.min(100, world.resources.power + 15);
        world.resources.water = Math.min(100, world.resources.water + 12);
        world.resources.food = Math.min(100, world.resources.food + 10);
        this.mood = "Sharp";
        world.addMemory(this.id, "Noticed a hidden shortcut in the castle ledger that saved supplies.", 0.85);
        world.logEvent("Akshay spotted an overlooked detail in the Library (+Food/Power/Water).", "crown");
        this.say("Found the bypass valve. You're welcome.", 3.6);
      } else if (action === "read_clue") {
        this.needs.focus = Math.min(100, this.needs.focus + 12);
        this.needs.energy = Math.min(100, this.needs.energy + 6);
        world.addMemory(this.id, "Relaxed with a dusty map in the Library.", 0.35);
      }
    },

    say(text, duration = 3.2) {
      this.speechText = text;
      this.speechTimer = duration;
      if (this.state !== "sleeping") this.state = "talking";
    },
  };
}
