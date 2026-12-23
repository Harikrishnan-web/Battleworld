// Agent Module: Harikrishnan
// Initial King — creative problem solver, inventive, sometimes creates problems and asks for help.

export const ANIMATION_STATES = [
  "idle",
  "walking",
  "talking",
  "sleeping",
  "laughing",
  "thinking",
  "personal",
];

// Draws Harikrishnan's crisp pixel-art sprite (anchor: bottom-center feet)
export function drawSprite(ctx, agent, isKing, time) {
  const x = Math.round(agent.x);
  const y = Math.round(agent.y);
  const dir = agent.facing || 1;
  const st = agent.state;
  const p = agent.palette;

  ctx.save();
  ctx.translate(x, y);

  // Sleeping horizontally
  if (st === "sleeping") {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(-10, -2, 20, 4);
    ctx.fillStyle = p.primary;
    ctx.fillRect(-9, -7, 13, 6);
    ctx.fillStyle = p.secondary;
    ctx.fillRect(-9, -7, 4, 6);
    ctx.fillStyle = p.skin;
    ctx.fillRect(4, -8, 6, 6);
    ctx.fillStyle = p.hair;
    ctx.fillRect(6, -9, 5, 3);
    const zOff = (time * 12) % 14;
    ctx.fillStyle = "#e8e0cf";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("z", 8, -11 - zOff * 0.6);
    ctx.fillText("Z", 12, -16 - zOff);
    ctx.restore();
    return;
  }

  // Contact shadow
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fillRect(-7, -2, 14, 4);

  const bob =
    st === "walking" ? Math.round(Math.abs(Math.sin(time * 10)) * 2) :
    st === "laughing" ? Math.round(Math.abs(Math.sin(time * 14)) * 3) :
    Math.round(Math.sin(time * 2.5) * 0.6);
  const legSwing = st === "walking" ? Math.round(Math.sin(time * 10) * 3) : 0;

  ctx.translate(0, -bob);
  ctx.scale(dir, 1);

  // Royal cape behind torso
  ctx.fillStyle = p.secondary;
  ctx.fillRect(-6, -15, 3, 12);
  if (isKing) ctx.fillRect(-7, -14, 2, 11);

  // Legs / boots
  ctx.fillStyle = "#2b211a";
  ctx.fillRect(-4 + legSwing, -6, 3, 6);
  ctx.fillRect(1 - legSwing, -6, 3, 6);

  // Tunic / coat
  ctx.fillStyle = p.primary;
  ctx.fillRect(-5, -15, 10, 10);
  // Belt + gold buckle
  ctx.fillStyle = "#3a281a";
  ctx.fillRect(-5, -9, 10, 2);
  ctx.fillStyle = "#f2c95e";
  ctx.fillRect(-1, -9, 2, 2);

  // Arms
  ctx.fillStyle = p.primary;
  if (st === "personal") {
    const swing = Math.round(Math.sin(time * 12) * 3);
    ctx.fillRect(4, -14 + swing, 4, 4);
    // Tiny wrench
    ctx.fillStyle = "#c8cdd4";
    ctx.fillRect(7, -16 + swing, 2, 6);
    ctx.fillRect(6, -17 + swing, 4, 2);
    // Occasional spark
    if (Math.sin(time * 18) > 0.72) {
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(9, -15 + swing, 3, 2);
      ctx.fillRect(10, -17 + swing, 2, 2);
    }
  } else if (st === "thinking") {
    ctx.fillRect(3, -15, 3, 5);
    ctx.fillStyle = p.skin;
    ctx.fillRect(3, -17, 2, 2);
  } else {
    ctx.fillRect(-6, -14 - legSwing * 0.4, 2, 7);
    ctx.fillRect(4, -14 + legSwing * 0.4, 2, 7);
  }

  // Head
  ctx.fillStyle = p.skin;
  ctx.fillRect(-4, -23, 8, 8);

  // Hair (spiky inventor tuft)
  ctx.fillStyle = p.hair;
  ctx.fillRect(-5, -25, 10, 4);
  ctx.fillRect(2, -26, 3, 2);
  ctx.fillRect(-4, -22, 1, 4);

  // Face
  ctx.fillStyle = "#171412";
  if (st === "laughing") {
    ctx.fillRect(-2, -19, 2, 1);
    ctx.fillRect(2, -19, 2, 1);
    ctx.fillStyle = "#5c261f";
    ctx.fillRect(-1, -17, 3, 2);
  } else {
    ctx.fillRect(-2, -20, 1, 2);
    ctx.fillRect(2, -20, 1, 2);
    if (st === "talking" && Math.sin(time * 16) > 0) {
      ctx.fillStyle = "#5c261f";
      ctx.fillRect(0, -17, 2, 2);
    }
  }

  // Crown if reigning king
  if (isKing) {
    ctx.fillStyle = "#f2c95e";
    ctx.fillRect(-4, -28, 8, 3);
    ctx.fillRect(-4, -30, 2, 2);
    ctx.fillRect(-1, -31, 2, 3);
    ctx.fillRect(2, -30, 2, 2);
    ctx.fillStyle = "#c94a3e";
    ctx.fillRect(-1, -27, 2, 1);
  }

  ctx.restore();

  // State glyphs above head
  if (st === "thinking") {
    ctx.fillStyle = "#f0e6d2";
    const dots = ".".repeat(1 + (Math.floor(time * 3) % 3));
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(dots, x, y - (isKing ? 34 : 29));
  } else if (st === "laughing") {
    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ha!", x + 10, y - 26 - ((time * 10) % 6));
  }
}

export function createHarikrishnan(env) {
  const spawn = env.getRoomCenter("throne_room");

  return {
    id: "harikrishnan",
    name: "Harikrishnan",
    shortName: "Hari",
    role: "Inventor",
    homeRoomId: "bedroom_hari",
    currentRoomId: "throne_room",
    x: spawn.x,
    y: spawn.y,
    targetX: spawn.x,
    targetY: spawn.y,
    path: [],
    facing: 1,
    palette: { primary: "#d49b4b", secondary: "#6a2f2a", skin: "#c8966c", hair: "#221b18" },
    personality: {
      traits: ["creative", "inventive", "ambitious", "occasionally chaotic"],
      summary: "Initial king who invents bold fixes and sometimes needs help when prototypes backfire.",
      speechStyle: "Enthusiastic, visionary, candid when asking for backup.",
      personalActivity: "tinkering",
      preferredRooms: ["workshop", "throne_room", "library", "courtyard"],
      talkativeness: 0.72,
      mishapChance: 0.22,
    },
    needs: { energy: 86, hunger: 80, social: 76, focus: 90 },
    mood: "Inspired",
    state: "idle",
    stateTimer: 0,
    activityCooldown: 0,
    speechText: "",
    speechTimer: 0,
    currentGoal: null,
    sampleLines: [
      "I have a brilliant idea—someone hold the ladder just in case.",
      "Okay, the prototype sparked, but technically that proves it works.",
      "We can fix this before sundown if we split the work.",
      "Wait—I need a second pair of hands in the workshop!",
      "New royal decree: more gears, fewer worries.",
    ],

    draw(ctx, isKing, time) {
      drawSprite(ctx, this, isKing, time);
    },

    decide(world) {
      if (this.needs.energy < 24) return { type: "sleep", roomId: this.homeRoomId, label: "resting" };
      if (this.needs.hunger < 30 && world.resources.food > 8) return { type: "eat", roomId: "dining_hall", label: "eating" };
      if (world.weather.powerOutage || world.resources.power < 48) {
        return { type: "work", roomId: "workshop", label: "inventing a power fix", action: "fix_power" };
      }
      if (world.resources.food < 40) {
        return { type: "work", roomId: "garden", label: "sketching an irrigation rig", action: "tend_garden" };
      }
      if (world.monarchy.currentKingId === this.id && Math.random() < 0.28) {
        return { type: "think", roomId: "throne_room", label: "planning castle upgrades" };
      }
      if (Math.random() < 0.45) {
        return { type: "personal", roomId: "workshop", label: "tinkering on a prototype", action: "tinker" };
      }
      return { type: "wander", roomId: this.pickRoom(["library", "courtyard", "throne_room", "kitchen"]), label: "exploring" };
    },

    pickRoom(list) {
      return list[Math.floor(Math.random() * list.length)];
    },

    // Physical outcome when completing a personal/work action
    onActionComplete(action, world) {
      if (action === "fix_power") {
        world.resources.power = Math.min(100, world.resources.power + 22);
        if (world.weather.powerOutage && world.resources.power >= 45) {
          world.weather.powerOutage = false;
          world.logEvent("Harikrishnan jury-rigged the generator and restored power!", "crown");
        }
        world.addMemory(this.id, "Repaired the castle power relay with a custom coil.", 0.8);
        this.say("Power relay is humming again!", 3.2);
      } else if (action === "tend_garden") {
        world.resources.food = Math.min(100, world.resources.food + 12);
        world.resources.water = Math.min(100, world.resources.water + 8);
        world.addMemory(this.id, "Built a quick water channel in the garden.", 0.55);
      } else if (action === "tinker") {
        if (Math.random() < this.personality.mishapChance) {
          world.resources.power = Math.max(0, world.resources.power - 14);
          this.mood = "Sheepish";
          world.addMemory(this.id, "My workshop prototype shorted out and drained power.", 0.75);
          world.logEvent("Harikrishnan's prototype sparked in the Workshop (-14 Power)! He calls for help.", "info");
          this.say("Uh... small spark! Akshay? Jeeva? Help?", 4.0);
          world.triggerHelpRequest(this, "workshop");
        } else {
          world.resources.power = Math.min(100, world.resources.power + 10);
          this.mood = "Inspired";
          world.addMemory(this.id, "Finished a clever workshop gadget (+Power).", 0.5);
          this.say("Ha! That actually worked on the first try.", 3.0);
        }
      }
    },

    say(text, duration = 3.2) {
      this.speechText = text;
      this.speechTimer = duration;
      if (this.state !== "sleeping") this.state = "talking";
    },
  };
}
