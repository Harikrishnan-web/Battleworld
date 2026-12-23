// Agent Module: Girijan
// Calm, philosophical, practical problem solver and musician.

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
    const zOff = (time * 10) % 13;
    ctx.fillStyle = "#e8e0cf";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("z", 8, -11 - zOff);
    ctx.restore();
    return;
  }

  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.fillRect(-7, -2, 14, 4);

  const bob =
    st === "walking" ? Math.round(Math.abs(Math.sin(time * 9)) * 2) :
    st === "laughing" ? Math.round(Math.abs(Math.sin(time * 12)) * 2) :
    Math.round(Math.sin(time * 2.2) * 0.6);
  const legSwing = st === "walking" ? Math.round(Math.sin(time * 9) * 2.5) : 0;

  ctx.translate(0, -bob);
  ctx.scale(dir, 1);

  // Legs
  ctx.fillStyle = p.secondary;
  ctx.fillRect(-4 + legSwing, -6, 3, 6);
  ctx.fillRect(1 - legSwing, -6, 3, 6);

  // Earthy musician kurta/tunic
  ctx.fillStyle = p.primary;
  ctx.fillRect(-5, -15, 10, 10);
  ctx.fillStyle = "#d9e3d2";
  ctx.fillRect(-1, -15, 2, 5);

  // Acoustic lute / guitar during personal music activity
  if (st === "personal") {
    ctx.fillStyle = "#9c6334";
    ctx.fillRect(-1, -13, 6, 6);
    ctx.fillStyle = "#6e421f";
    ctx.fillRect(5, -15, 6, 2);
    ctx.fillStyle = "#e8d5b0";
    ctx.fillRect(1, -11, 2, 2);
  } else {
    ctx.fillStyle = p.primary;
    ctx.fillRect(-6, -14 - legSwing * 0.35, 2, 7);
    ctx.fillRect(4, -14 + legSwing * 0.35, 2, 7);
  }

  // Head
  ctx.fillStyle = p.skin;
  ctx.fillRect(-4, -23, 8, 8);

  // Wavy calm hair
  ctx.fillStyle = p.hair;
  ctx.fillRect(-5, -25, 10, 4);
  ctx.fillRect(-5, -22, 2, 4);
  ctx.fillRect(3, -22, 2, 3);

  // Face
  ctx.fillStyle = "#171412";
  ctx.fillRect(-2, -20, 1, 2);
  ctx.fillRect(2, -20, 1, 2);
  if (st === "talking" && Math.sin(time * 13) > 0.1) {
    ctx.fillStyle = "#5c261f";
    ctx.fillRect(0, -17, 2, 1);
  } else if (st === "laughing") {
    ctx.fillStyle = "#5c261f";
    ctx.fillRect(-1, -17, 3, 2);
  }

  if (isKing) {
    ctx.fillStyle = "#f2c95e";
    ctx.fillRect(-4, -28, 8, 3);
    ctx.fillRect(-4, -30, 2, 2);
    ctx.fillRect(-1, -31, 2, 3);
    ctx.fillRect(2, -30, 2, 2);
  }

  ctx.restore();

  // Floating musical notes while playing
  if (st === "personal") {
    const nOff = (time * 14) % 14;
    ctx.fillStyle = "#c9b3f0";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("♪", x + 10, y - 18 - nOff);
    ctx.fillText("♫", x - 9, y - 22 - ((nOff + 6) % 14));
  } else if (st === "thinking") {
    ctx.fillStyle = "#f0e6d2";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("...", x, y - (isKing ? 34 : 29));
  }
}

export function createGirijan(env) {
  const spawn = env.getRoomCenter("music_room");

  return {
    id: "girijan",
    name: "Girijan",
    shortName: "Girijan",
    role: "Musician",
    homeRoomId: "bedroom_girijan",
    currentRoomId: "music_room",
    x: spawn.x,
    y: spawn.y,
    targetX: spawn.x,
    targetY: spawn.y,
    path: [],
    facing: -1,
    palette: { primary: "#8ab17d", secondary: "#2d3f2a", skin: "#bf8c63", hair: "#211d1a" },
    personality: {
      traits: ["calm", "philosophical", "practical", "musical"],
      summary: "Grounds the castle with steady practical fixes, gentle wisdom, and evening melodies.",
      speechStyle: "Measured, reflective, practical.",
      personalActivity: "playing_music",
      preferredRooms: ["music_room", "garden", "courtyard", "library"],
      talkativeness: 0.56,
    },
    needs: { energy: 82, hunger: 80, social: 72, focus: 88 },
    mood: "Peaceful",
    state: "idle",
    stateTimer: 0,
    activityCooldown: 0,
    speechText: "",
    speechTimer: 0,
    currentGoal: null,
    sampleLines: [
      "Every storm keeps its own tempo; we just stay in rhythm.",
      "Let's fix what's broken first and write a song about it later.",
      "Even a cracked string still teaches you how to listen.",
      "Small steady steps outlast loud panic.",
      "The garden teaches patience better than any book.",
    ],

    draw(ctx, isKing, time) {
      drawSprite(ctx, this, isKing, time);
    },

    decide(world) {
      if (this.needs.energy < 24) return { type: "sleep", roomId: this.homeRoomId, label: "resting" };
      if (this.needs.hunger < 30 && world.resources.food > 8) return { type: "eat", roomId: "dining_hall", label: "eating" };
      if (world.resources.food < 52) {
        return { type: "work", roomId: "garden", label: "harvesting herbs & produce", action: "harvest_garden" };
      }
      if (world.resources.water < 50) {
        return { type: "work", roomId: "courtyard", label: "checking the well", action: "well_water" };
      }
      if (world.weather.powerOutage) {
        return { type: "work", roomId: "workshop", label: "wiring a practical bypass", action: "steady_fix" };
      }
      if (Math.random() < 0.55) {
        return { type: "personal", roomId: "music_room", label: "playing music", action: "play_music" };
      }
      return { type: "wander", roomId: this.pickRoom(["garden", "library", "courtyard", "music_room"]), label: "reflecting" };
    },

    pickRoom(list) {
      return list[Math.floor(Math.random() * list.length)];
    },

    onActionComplete(action, world) {
      if (action === "harvest_garden") {
        world.resources.food = Math.min(100, world.resources.food + 20);
        world.addMemory(this.id, "Tended the garden and brought fresh harvest to the stores.", 0.65);
        this.say("Fresh harvest is ready.", 3.0);
      } else if (action === "well_water") {
        world.resources.water = Math.min(100, world.resources.water + 18);
        world.addMemory(this.id, "Cleared the well pump and topped up castle water.", 0.6);
      } else if (action === "steady_fix") {
        world.resources.power = Math.min(100, world.resources.power + 16);
        world.addMemory(this.id, "Calmed everyone and patched the workshop wiring.", 0.75);
      } else if (action === "play_music") {
        this.mood = "Peaceful";
        for (const other of world.agents) {
          other.needs.focus = Math.min(100, other.needs.focus + 6);
          if (other.id !== this.id) {
            other.needs.social = Math.min(100, other.needs.social + 6);
            world.adjustRelationship(this.id, other.id, 2);
          }
        }
        world.addMemory(this.id, "Played a soothing melody in the Music Room.", 0.45);
      }
    },

    say(text, duration = 3.2) {
      this.speechText = text;
      this.speechTimer = duration;
      if (this.state !== "sleeping") this.state = "talking";
    },
  };
}
