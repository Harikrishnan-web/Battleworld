// Agent Module: Avaninth Sugunan
// Intelligent comedian who makes clever shark jokes and lifts everyone's spirits.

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
    const zOff = (time * 11) % 13;
    ctx.fillStyle = "#e8e0cf";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("z", 9, -12 - zOff);
    ctx.restore();
    return;
  }

  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fillRect(-7, -2, 14, 4);

  const bob =
    st === "walking" ? Math.round(Math.abs(Math.sin(time * 11)) * 2) :
    st === "laughing" ? Math.round(Math.abs(Math.sin(time * 15)) * 3) :
    st === "personal" ? Math.round(Math.abs(Math.sin(time * 9)) * 2) :
    Math.round(Math.sin(time * 3) * 0.6);
  const legSwing = st === "walking" ? Math.round(Math.sin(time * 11) * 3) : 0;

  ctx.translate(0, -bob);
  ctx.scale(dir, 1);

  // Legs
  ctx.fillStyle = p.secondary;
  ctx.fillRect(-4 + legSwing, -6, 3, 6);
  ctx.fillRect(1 - legSwing, -6, 3, 6);

  // Shark-blue jacket with crisp lapel
  ctx.fillStyle = p.primary;
  ctx.fillRect(-5, -15, 10, 10);
  ctx.fillStyle = "#d9effa";
  ctx.fillRect(-2, -15, 4, 5);
  // Subtle dorsal-fin collar emblem
  ctx.fillStyle = "#1f3e52";
  ctx.fillRect(-1, -13, 2, 2);

  // Arms
  ctx.fillStyle = p.primary;
  if (st === "personal") {
    // Expressive stand-up gesture
    const wave = Math.round(Math.sin(time * 12) * 3);
    ctx.fillRect(4, -17 + wave, 3, 6);
    ctx.fillRect(-7, -13 - wave * 0.5, 2, 5);
  } else {
    ctx.fillRect(-6, -14 - legSwing * 0.4, 2, 7);
    ctx.fillRect(4, -14 + legSwing * 0.4, 2, 7);
  }

  // Head
  ctx.fillStyle = p.skin;
  ctx.fillRect(-4, -23, 8, 8);

  // Hair
  ctx.fillStyle = p.hair;
  ctx.fillRect(-4, -25, 9, 4);
  ctx.fillRect(1, -26, 3, 2);

  // Face (big grin!)
  ctx.fillStyle = "#171412";
  ctx.fillRect(-2, -20, 1, 2);
  ctx.fillRect(2, -20, 1, 2);
  ctx.fillStyle = st === "laughing" || st === "personal" ? "#f5f5f5" : "#5c261f";
  ctx.fillRect(-1, -17, 4, st === "laughing" ? 2 : 1);

  if (isKing) {
    ctx.fillStyle = "#f2c95e";
    ctx.fillRect(-4, -28, 8, 3);
    ctx.fillRect(-4, -30, 2, 2);
    ctx.fillRect(-1, -31, 2, 3);
    ctx.fillRect(2, -30, 2, 2);
  }

  ctx.restore();

  if (st === "laughing" || st === "personal") {
    ctx.fillStyle = "#8cd4f5";
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(st === "laughing" ? "haha!" : "♪", x + 10, y - 27 - ((time * 9) % 6));
  } else if (st === "thinking") {
    ctx.fillStyle = "#f0e6d2";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("...", x, y - (isKing ? 34 : 29));
  }
}

export function createAvaninth(env) {
  const spawn = env.getRoomCenter("courtyard");

  return {
    id: "avaninth",
    name: "Avaninth Sugunan",
    shortName: "Avaninth",
    role: "Comedian",
    homeRoomId: "bedroom_avaninth",
    currentRoomId: "courtyard",
    x: spawn.x,
    y: spawn.y,
    targetX: spawn.x,
    targetY: spawn.y,
    path: [],
    facing: 1,
    palette: { primary: "#5fa8d3", secondary: "#203b4f", skin: "#c59066", hair: "#1e1a18" },
    personality: {
      traits: ["witty", "intelligent", "playful", "observant"],
      summary: "Intelligent comedian who keeps morale buoyant with sharp timing and shark jokes.",
      speechStyle: "Clever banter, upbeat energy, unstoppable shark puns.",
      personalActivity: "joking",
      preferredRooms: ["courtyard", "dining_hall", "kitchen", "music_room"],
      talkativeness: 0.88,
    },
    needs: { energy: 85, hunger: 82, social: 92, focus: 78 },
    mood: "Amused",
    state: "idle",
    stateTimer: 0,
    activityCooldown: 0,
    speechText: "",
    speechTimer: 0,
    currentGoal: null,
    sampleLines: [
      "Relax—we're only one outage away from a real loan-shark situation.",
      "That storm looks bad, so let's keep our fin-ess.",
      "If the courtyard floods, I'm charging entry to the shark tank.",
      "Why did the shark join the castle council? Great jaw-b ethic.",
      "Don't panic—that's just a great white lie about our rations.",
      "This plan is so sharp it's got two rows of teeth.",
      "Take a deep breath. We've got bigger fish to fry—mostly sharks.",
    ],

    draw(ctx, isKing, time) {
      drawSprite(ctx, this, isKing, time);
    },

    decide(world) {
      if (this.needs.energy < 24) return { type: "sleep", roomId: this.homeRoomId, label: "resting" };
      if (this.needs.hunger < 30 && world.resources.food > 8) return { type: "eat", roomId: "dining_hall", label: "eating" };
      if (world.resources.food < 45) {
        return { type: "work", roomId: "kitchen", label: "whipping up snacks", action: "cook_snacks" };
      }
      if (Math.random() < 0.55) {
        return { type: "personal", roomId: this.pickRoom(["courtyard", "dining_hall", "throne_room"]), label: "telling shark jokes", action: "shark_comedy" };
      }
      return { type: "wander", roomId: this.pickRoom(["music_room", "garden", "workshop", "courtyard"]), label: "mingling" };
    },

    pickRoom(list) {
      return list[Math.floor(Math.random() * list.length)];
    },

    onActionComplete(action, world) {
      if (action === "cook_snacks") {
        world.resources.food = Math.min(100, world.resources.food + 14);
        world.addMemory(this.id, "Cooked snacks while cracking shark jokes.", 0.5);
        this.say("Dinner's served—careful, it bites!", 3.2);
      } else if (action === "shark_comedy") {
        const line = this.sampleLines[Math.floor(Math.random() * this.sampleLines.length)];
        this.state = "laughing";
        this.mood = "Amused";
        this.say(line, 3.8);
        for (const other of world.agents) {
          if (other.id === this.id) continue;
          const dist = Math.hypot(other.x - this.x, other.y - this.y);
          if (dist < 140) {
            other.needs.social = Math.min(100, other.needs.social + 14);
            world.adjustRelationship(this.id, other.id, 4);
            if (other.state !== "sleeping") {
              other.state = "laughing";
              other.stateTimer = 2.0;
            }
            world.addMemory(other.id, `Laughed at Avaninth's shark joke in ${world.getRoom(this.currentRoomId)?.label || "the castle"}.`, 0.45);
          }
        }
      }
    },

    say(text, duration = 3.5) {
      this.speechText = text;
      this.speechTimer = duration;
      if (this.state !== "sleeping") this.state = "talking";
    },
  };
}
