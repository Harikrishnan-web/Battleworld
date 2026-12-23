// Agent Module: Jeeva
// Silent male athlete with excellent soft skills; speaks rarely but meaningfully.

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
    const zOff = (time * 10) % 12;
    ctx.fillStyle = "#e8e0cf";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("Z", 10, -14 - zOff);
    ctx.restore();
    return;
  }

  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fillRect(-7, -2, 14, 4);

  const workout = st === "personal" ? Math.round(Math.abs(Math.sin(time * 8)) * 4) : 0;
  const bob =
    st === "walking" ? Math.round(Math.abs(Math.sin(time * 10)) * 2) :
    st === "laughing" ? Math.round(Math.abs(Math.sin(time * 12)) * 2) :
    workout;
  const legSwing = st === "walking" ? Math.round(Math.sin(time * 10) * 3) : 0;

  ctx.translate(0, -bob);
  ctx.scale(dir, 1);

  // Legs (athletic stance)
  ctx.fillStyle = p.secondary;
  ctx.fillRect(-4 + legSwing, -6, 3, 6);
  ctx.fillRect(1 - legSwing, -6, 3, 6);

  // Broad athletic shoulders & tunic
  ctx.fillStyle = p.primary;
  ctx.fillRect(-6, -16, 12, 11);
  // Diagonal sash
  ctx.fillStyle = "#d9efe9";
  ctx.fillRect(-4, -15, 2, 2);
  ctx.fillRect(-2, -13, 2, 2);
  ctx.fillRect(0, -11, 2, 2);
  ctx.fillRect(2, -9, 2, 2);

  // Arms + training barbell/dumbbell
  ctx.fillStyle = p.skin;
  if (st === "personal") {
    ctx.fillRect(-8, -16 - workout * 0.6, 2, 6);
    ctx.fillRect(6, -16 - workout * 0.6, 2, 6);
    ctx.fillStyle = "#3a3d42";
    ctx.fillRect(-10, -18 - workout * 0.6, 20, 2);
    ctx.fillStyle = "#6c737d";
    ctx.fillRect(-11, -20 - workout * 0.6, 3, 6);
    ctx.fillRect(8, -20 - workout * 0.6, 3, 6);
  } else if (st === "thinking") {
    ctx.fillRect(4, -16, 2, 5);
  } else {
    ctx.fillRect(-7, -15 - legSwing * 0.4, 2, 7);
    ctx.fillRect(5, -15 + legSwing * 0.4, 2, 7);
  }

  // Head
  ctx.fillStyle = p.skin;
  ctx.fillRect(-4, -24, 8, 8);

  // Hair + headband
  ctx.fillStyle = p.hair;
  ctx.fillRect(-4, -26, 8, 4);
  ctx.fillStyle = "#e8f2ee";
  ctx.fillRect(-4, -22, 8, 2);

  // Face (calm, focused)
  ctx.fillStyle = "#171412";
  if (st === "laughing") {
    ctx.fillRect(-2, -19, 2, 1);
    ctx.fillRect(2, -19, 2, 1);
    ctx.fillStyle = "#5c261f";
    ctx.fillRect(0, -17, 2, 1);
  } else {
    ctx.fillRect(-2, -20, 1, 2);
    ctx.fillRect(2, -20, 1, 2);
    if (st === "talking" && Math.sin(time * 12) > 0.2) {
      ctx.fillStyle = "#5c261f";
      ctx.fillRect(0, -17, 2, 1);
    }
  }

  if (isKing) {
    ctx.fillStyle = "#f2c95e";
    ctx.fillRect(-4, -29, 8, 3);
    ctx.fillRect(-4, -31, 2, 2);
    ctx.fillRect(-1, -32, 2, 3);
    ctx.fillRect(2, -31, 2, 2);
  }

  ctx.restore();

  if (st === "thinking") {
    ctx.fillStyle = "#f0e6d2";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("...", x, y - (isKing ? 35 : 30));
  }
}

export function createJeeva(env) {
  const spawn = env.getRoomCenter("training_ground");

  return {
    id: "jeeva",
    name: "Jeeva",
    shortName: "Jeeva",
    role: "Athlete",
    homeRoomId: "bedroom_jeeva",
    currentRoomId: "training_ground",
    x: spawn.x,
    y: spawn.y,
    targetX: spawn.x,
    targetY: spawn.y,
    path: [],
    facing: -1,
    palette: { primary: "#5ba89e", secondary: "#263634", skin: "#b9845c", hair: "#1a1716" },
    personality: {
      traits: ["silent", "athletic", "empathetic", "steady"],
      summary: "Disciplined athlete with strong soft skills; speaks rarely, yet his words steady the whole castle.",
      speechStyle: "Sparse, calm, deeply meaningful.",
      personalActivity: "training",
      preferredRooms: ["training_ground", "courtyard", "garden", "kitchen"],
      talkativeness: 0.24,
    },
    needs: { energy: 92, hunger: 78, social: 62, focus: 88 },
    mood: "Steady",
    state: "idle",
    stateTimer: 0,
    activityCooldown: 0,
    speechText: "",
    speechTimer: 0,
    currentGoal: null,
    sampleLines: [
      "Breathe. Start again.",
      "I've got this side.",
      "Good work, everyone.",
      "You're not alone in this.",
      "Steady hands.",
    ],

    draw(ctx, isKing, time) {
      drawSprite(ctx, this, isKing, time);
    },

    decide(world) {
      if (this.needs.energy < 22) return { type: "sleep", roomId: this.homeRoomId, label: "resting" };
      if (this.needs.hunger < 30 && world.resources.food > 8) return { type: "eat", roomId: "dining_hall", label: "eating" };
      if (world.resources.water < 55) return { type: "work", roomId: "courtyard", label: "hauling water", action: "haul_water" };
      if (world.resources.food < 55) return { type: "work", roomId: "kitchen", label: "prepping hearty rations", action: "cook_meal" };
      if (world.weather.powerOutage || world.resources.power < 40) {
        return { type: "work", roomId: "workshop", label: "helping lift heavy coils", action: "assist_power" };
      }
      if (Math.random() < 0.5) {
        return { type: "personal", roomId: "training_ground", label: "training", action: "train" };
      }
      return { type: "wander", roomId: this.pickRoom(["garden", "courtyard", "dining_hall", "training_ground"]), label: "checking on residents" };
    },

    pickRoom(list) {
      return list[Math.floor(Math.random() * list.length)];
    },

    onActionComplete(action, world) {
      if (action === "haul_water") {
        world.resources.water = Math.min(100, world.resources.water + 24);
        world.addMemory(this.id, "Drew fresh water from the courtyard well for everyone.", 0.65);
        this.say("Water barrels are full.", 2.6);
      } else if (action === "cook_meal") {
        world.resources.food = Math.min(100, world.resources.food + 18);
        world.addMemory(this.id, "Quietly cooked a filling meal for the castle.", 0.65);
      } else if (action === "assist_power") {
        world.resources.power = Math.min(100, world.resources.power + 16);
        if (world.weather.powerOutage && world.resources.power >= 45) {
          world.weather.powerOutage = false;
          world.logEvent("Jeeva hauled the backup generator online. Power restored.", "crown");
        }
        world.addMemory(this.id, "Helped restore power during the outage.", 0.8);
        this.say("Hold steady. Done.", 2.4);
      } else if (action === "train") {
        this.mood = "Focused";
        this.needs.focus = Math.min(100, this.needs.focus + 10);
        world.addMemory(this.id, "Completed a quiet training session.", 0.3);
      }
    },

    say(text, duration = 2.6) {
      this.speechText = text;
      this.speechTimer = duration;
      if (this.state !== "sleeping") this.state = "talking";
    },
  };
}
