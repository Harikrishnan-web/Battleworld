// BATTLEWORLD — Complete Simulation Engine
// Runs 100% client-side on GitHub Pages (zero build step, zero backend required).
// Manages pixel-art castle rendering, doorway pathfinding, collisions, animations,
// needs, memories, relationships, autonomous dialogue, elections, weather, and optional LLM calls.

import { GodController } from "./god.js";
import { createHarikrishnan } from "./agents/harikrishnan.js";
import { createJeeva } from "./agents/jeeva.js";
import { createAkshay } from "./agents/akshay.js";
import { createAvaninth } from "./agents/avaninth.js";
import { createGirijan } from "./agents/girijan.js";

export const TILE_SIZE = 32;
export const GRID_COLS = 30;
export const GRID_ROWS = 19;

// Exact gap-free 14-room castle + 3 narrow connecting corridors (interior x:1..28, y:1..17)
export const CASTLE_ROOMS = [
  { id: "library",          label: "Library",         x: 1,  y: 1,  w: 9,  h: 5, kind: "room",     floor: "wood_dark",  accent: "#b88e56" },
  { id: "throne_room",      label: "Throne Room",     x: 10, y: 1,  w: 10, h: 5, kind: "room",     floor: "marble",     accent: "#e4b654" },
  { id: "music_room",       label: "Music Room",      x: 20, y: 1,  w: 9,  h: 5, kind: "room",     floor: "wood_warm",  accent: "#9e86c7" },

  { id: "hall_north",       label: "Grand Hall",      x: 1,  y: 6,  w: 28, h: 1, kind: "corridor", floor: "stone_hall", accent: "#8c8273" },

  { id: "bedroom_hari",     label: "Hari's Room",     x: 1,  y: 7,  w: 4,  h: 5, kind: "room",     floor: "wood_warm",  accent: "#d49b4b" },
  { id: "bedroom_jeeva",    label: "Jeeva's Room",    x: 1,  y: 12, w: 4,  h: 6, kind: "room",     floor: "wood_cool",  accent: "#5ba89e" },

  { id: "hall_west",        label: "West Hall",       x: 5,  y: 7,  w: 1,  h: 11, kind: "corridor", floor: "stone_hall", accent: "#8c8273" },

  { id: "kitchen",          label: "Kitchen",         x: 6,  y: 7,  w: 4,  h: 3, kind: "room",     floor: "tile_warm",  accent: "#d67a52" },
  { id: "dining_hall",      label: "Dining Hall",     x: 6,  y: 10, w: 4,  h: 4, kind: "room",     floor: "wood_dark",  accent: "#d4a76a" },
  { id: "bedroom_girijan",  label: "Girijan's Room",  x: 6,  y: 14, w: 4,  h: 4, kind: "room",     floor: "wood_sage",  accent: "#8ab17d" },

  { id: "courtyard",        label: "Courtyard",       x: 10, y: 7,  w: 10, h: 6, kind: "room",     floor: "cobble",     accent: "#c7bfa8" },
  { id: "garden",           label: "Garden",          x: 10, y: 13, w: 10, h: 5, kind: "room",     floor: "grass",      accent: "#73b868" },

  { id: "workshop",         label: "Workshop",        x: 20, y: 7,  w: 4,  h: 4, kind: "room",     floor: "stone_dark", accent: "#c47d43" },
  { id: "training_ground",  label: "Training Ground", x: 20, y: 11, w: 4,  h: 7, kind: "room",     floor: "sand",       accent: "#c9975a" },

  { id: "hall_east",        label: "East Hall",       x: 24, y: 7,  w: 1,  h: 11, kind: "corridor", floor: "stone_hall", accent: "#8c8273" },

  { id: "bedroom_akshay",   label: "Akshay's Room",   x: 25, y: 7,  w: 4,  h: 5, kind: "room",     floor: "wood_slate", accent: "#8c92c4" },
  { id: "bedroom_avaninth", label: "Avaninth's Room", x: 25, y: 12, w: 4,  h: 6, kind: "room",     floor: "wood_blue",  accent: "#5fa8d3" },
];

// Explicit doorway edges between adjacent tiles: [x1, y1, x2, y2]
// Edge-based walls keep rooms spacious AND guarantee 100% visual-to-collision accuracy.
const DOORS = [
  // North wing <-> Grand Hall
  [5, 5, 5, 6],
  [14, 5, 14, 6], [15, 5, 15, 6],
  [24, 5, 24, 6],
  // Grand Hall <-> West/East corridors & Courtyard
  [5, 6, 5, 7],
  [14, 6, 14, 7], [15, 6, 15, 7],
  [24, 6, 24, 7],
  // Far-west bedrooms <-> West Hall
  [4, 9, 5, 9],
  [4, 14, 5, 14],
  // West Hall <-> Kitchen, Dining Hall, Girijan's Room
  [5, 8, 6, 8],
  [5, 11, 6, 11],
  [5, 15, 6, 15],
  // Kitchen <-> Dining Hall & Courtyard
  [7, 9, 7, 10],
  [9, 8, 10, 8],
  // Dining Hall <-> Courtyard
  [9, 11, 10, 11],
  // Girijan's Room <-> Garden
  [9, 15, 10, 15],
  // Courtyard <-> Garden (open double walkway)
  [14, 12, 14, 13], [15, 12, 15, 13],
  // Courtyard / Garden <-> Workshop / Training Ground
  [19, 8, 20, 8],
  [19, 14, 20, 14],
  // Workshop / Training Ground <-> East Hall
  [23, 8, 24, 8],
  [23, 14, 24, 14],
  // East Hall <-> Far-east bedrooms
  [24, 9, 25, 9],
  [24, 14, 25, 14],
];

// Wall torch positions (tile center x, y)
const TORCH_POSITIONS = [
  [1.5, 1.3], [9.5, 1.3],
  [11.5, 1.3], [18.5, 1.3],
  [20.5, 1.3], [28.5, 1.3],
  [10.4, 7.4], [19.6, 7.4],
  [10.4, 12.6], [19.6, 12.6],
  [6.4, 7.4], [6.4, 10.4],
  [20.4, 7.4], [20.4, 11.4],
];

function edgeKey(x1, y1, x2, y2) {
  return x1 < x2 || (x1 === x2 && y1 < y2)
    ? `${x1},${y1}|${x2},${y2}`
    : `${x2},${y2}|${x1},${y1}`;
}

export class BattleworldEnvironment {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;

    this.rooms = CASTLE_ROOMS;
    this.roomMap = new Map(this.rooms.map((r) => [r.id, r]));
    this.tileRoomGrid = this.buildTileRoomGrid();
    this.doorSet = new Set(DOORS.map(([a, b, c, d]) => edgeKey(a, b, c, d)));

    // Offscreen static castle art cache
    this.castleCache = document.createElement("canvas");
    this.castleCache.width = canvas.width;
    this.castleCache.height = canvas.height;
    this.renderCastleStatic(this.castleCache.getContext("2d"));

    // Rain particle field for thunderstorms
    this.rain = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      len: 8 + Math.random() * 10,
      speed: 260 + Math.random() * 140,
    }));

    // Core simulation clock
    this.running = true;
    this.speed = 1;
    this.simMinutes = 8 * 60; // Day 1, 08:00
    this.realTime = 0;
    this.lastFrameTime = 0;
    this.rafId = null;
    this.uiAccumulator = 0;
    this.chatCooldown = 3.0;
    this.lastElectionDay = 1;
    this.selectedAgentId = null;

    // World state
    this.resources = { food: 85, power: 90, water: 90 };
    this.weather = { condition: "Clear", intensity: 0, powerOutage: false, flashTimer: 0 };
    this.monarchy = {
      currentKingId: "harikrishnan",
      termStartedDay: 1,
      history: [{ day: 1, kingId: "harikrishnan", reason: "Founding Crown" }],
    };

    // Memory & relationship stores
    this.memories = new Map();
    this.relationships = new Map();
    this.eventLog = [];

    // Optional session-only online LLM config (never hardcoded)
    this.llmConfig = this.loadLLMConfig();

    // Agents
    this.agents = [
      createHarikrishnan(this),
      createJeeva(this),
      createAkshay(this),
      createAvaninth(this),
      createGirijan(this),
    ];
    this.initAgentStores();
    this.assignInitialGoals();

    this.god = new GodController(this);

    // Cache DOM elements
    this.dom = {
      day: document.getElementById("hud-day"),
      time: document.getElementById("hud-time"),
      king: document.getElementById("hud-king"),
      weather: document.getElementById("hud-weather"),
      food: document.getElementById("hud-food"),
      power: document.getElementById("hud-power"),
      water: document.getElementById("hud-water"),
      agentList: document.getElementById("agent-list"),
      eventLog: document.getElementById("event-log"),
      inspectorBlock: document.getElementById("inspector-block"),
      inspectorName: document.getElementById("inspector-name"),
      inspectorBody: document.getElementById("inspector-body"),
      btnCloseInspector: document.getElementById("btn-close-inspector"),
      btnRun: document.getElementById("btn-toggle-run"),
      btnSpeed: document.getElementById("btn-speed"),
      btnLLM: document.getElementById("btn-llm-settings"),
      llmModal: document.getElementById("llm-modal"),
      btnCloseLLM: document.getElementById("btn-close-llm"),
      llmForm: document.getElementById("llm-form"),
      llmEnabled: document.getElementById("llm-enabled"),
      llmEndpoint: document.getElementById("llm-endpoint"),
      llmModel: document.getElementById("llm-model"),
      llmKey: document.getElementById("llm-key"),
      btnLLMClear: document.getElementById("btn-llm-clear"),
      llmStatus: document.getElementById("llm-status"),
    };

    this.bindControls();
    this.logEvent("Welcome to BATTLEWORLD. Harikrishnan wears the founding crown.", "crown");
    this.renderUI();
    this.start();
  }

  buildTileRoomGrid() {
    const grid = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(null));
    for (const r of this.rooms) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          if (y >= 0 && y < GRID_ROWS && x >= 0 && x < GRID_COLS) {
            grid[y][x] = r.id;
          }
        }
      }
    }
    return grid;
  }

  initAgentStores() {
    for (const a of this.agents) {
      this.memories.set(a.id, [
        { day: 1, text: `Awoke in ${this.getRoom(a.homeRoomId)?.label || "the castle"}.`, importance: 0.4 },
      ]);
    }
    for (let i = 0; i < this.agents.length; i++) {
      for (let j = i + 1; j < this.agents.length; j++) {
        this.relationships.set(this.pairKey(this.agents[i].id, this.agents[j].id), 18);
      }
    }
  }

  assignInitialGoals() {
    const starters = {
      harikrishnan: { type: "think", roomId: "throne_room", label: "surveying the kingdom" },
      jeeva: { type: "personal", roomId: "training_ground", label: "training", action: "train" },
      akshay: { type: "personal", roomId: "library", label: "reading leisurely", action: "read_clue" },
      avaninth: { type: "personal", roomId: "courtyard", label: "telling shark jokes", action: "shark_comedy" },
      girijan: { type: "personal", roomId: "music_room", label: "playing music", action: "play_music" },
    };
    for (const a of this.agents) {
      a.currentGoal = starters[a.id];
      a.state = a.currentGoal.type === "personal" ? "personal" : "thinking";
      a.stateTimer = 2.5 + Math.random() * 2.5;
    }
  }

  pairKey(a, b) {
    return [a, b].sort().join("::");
  }

  getRoom(roomId) {
    return this.roomMap.get(roomId) || null;
  }

  getRoomAtTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= GRID_COLS || ty >= GRID_ROWS) return null;
    return this.tileRoomGrid[ty][tx];
  }

  getRoomCenter(roomId) {
    const r = this.getRoom(roomId);
    if (!r) return { x: 15 * TILE_SIZE, y: 9.5 * TILE_SIZE };
    return {
      x: (r.x + r.w / 2) * TILE_SIZE,
      y: (r.y + r.h / 2) * TILE_SIZE,
    };
  }

  getRoomSpot(roomId) {
    const r = this.getRoom(roomId);
    if (!r) return { tx: 14, ty: 9 };
    const tx = r.x + Math.floor(Math.random() * r.w);
    const ty = r.y + Math.floor(Math.random() * r.h);
    return { tx, ty };
  }

  getAgentById(id) {
    return this.agents.find((a) => a.id === id) || null;
  }

  // Exact wall & doorway collision check
  canStep(x1, y1, x2, y2) {
    if (x2 < 1 || y2 < 1 || x2 >= GRID_COLS - 1 || y2 >= GRID_ROWS - 1) return false;
    const r1 = this.tileRoomGrid[y1]?.[x1];
    const r2 = this.tileRoomGrid[y2]?.[x2];
    if (!r1 || !r2) return false;
    if (r1 === r2) return true;
    return this.doorSet.has(edgeKey(x1, y1, x2, y2));
  }

  // BFS shortest path through castle corridors & doorways
  findPath(startTile, goalTile) {
    const sx = startTile.tx;
    const sy = startTile.ty;
    const gx = goalTile.tx;
    const gy = goalTile.ty;
    if (sx === gx && sy === gy) return [];

    const key = (x, y) => `${x},${y}`;
    const queue = [{ x: sx, y: sy }];
    const visited = new Set([key(sx, sy)]);
    const parent = new Map();
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.x === gx && cur.y === gy) {
        const path = [];
        let node = cur;
        while (!(node.x === sx && node.y === sy)) {
          path.push({ tx: node.x, ty: node.y });
          node = parent.get(key(node.x, node.y));
        }
        path.reverse();
        return path;
      }
      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const k = key(nx, ny);
        if (visited.has(k)) continue;
        if (!this.canStep(cur.x, cur.y, nx, ny)) continue;
        visited.add(k);
        parent.set(k, cur);
        queue.push({ x: nx, y: ny });
      }
    }
    return [];
  }

  addMemory(agentId, text, importance = 0.5) {
    const list = this.memories.get(agentId) || [];
    list.unshift({ day: this.getDay(), text, importance });
    if (list.length > 30) list.pop();
    this.memories.set(agentId, list);
  }

  getRelationship(idA, idB) {
    return this.relationships.get(this.pairKey(idA, idB)) ?? 0;
  }

  adjustRelationship(idA, idB, delta) {
    if (idA === idB) return;
    const key = this.pairKey(idA, idB);
    const current = this.relationships.get(key) ?? 0;
    this.relationships.set(key, Math.max(-100, Math.min(100, current + delta)));
  }

  triggerHelpRequest(requester, roomId) {
    for (const a of this.agents) {
      if (a.id === requester.id) continue;
      if (a.id === "jeeva" || a.id === "akshay") {
        this.assignGoal(a, {
          type: "work",
          roomId,
          label: `helping ${requester.shortName}`,
          action: a.id === "jeeva" ? "assist_power" : "clever_insight",
        });
        this.adjustRelationship(requester.id, a.id, 6);
      }
    }
  }

  runRoyalElection(reason = "Scheduled Election") {
    const votes = new Map(this.agents.map((a) => [a.id, 0]));
    const summary = [];

    for (const voter of this.agents) {
      let best = voter;
      let bestScore = -Infinity;
      for (const cand of this.agents) {
        const rel = voter.id === cand.id ? 25 : this.getRelationship(voter.id, cand.id);
        const moodBonus = cand.mood === "Inspired" || cand.mood === "Sharp" || cand.mood === "Peaceful" ? 12 : 0;
        const crisisBonus = this.resources.power < 40 && cand.id === "harikrishnan" ? -10 : 0;
        const score = rel + moodBonus + crisisBonus + Math.random() * 18;
        if (score > bestScore) {
          bestScore = score;
          best = cand;
        }
      }
      votes.set(best.id, (votes.get(best.id) || 0) + 1);
      summary.push(`${voter.shortName}→${best.shortName}`);
    }

    let winner = this.agents[0];
    let topVotes = -1;
    for (const a of this.agents) {
      const count = votes.get(a.id) || 0;
      if (count > topVotes) {
        topVotes = count;
        winner = a;
      }
    }

    const prevKingId = this.monarchy.currentKingId;
    this.monarchy.currentKingId = winner.id;
    this.monarchy.termStartedDay = this.getDay();
    this.monarchy.history.push({ day: this.getDay(), kingId: winner.id, reason });

    const note =
      prevKingId === winner.id
        ? `${winner.name} retained the crown (${topVotes}/5 votes). [${summary.join(", ")}]`
        : `NEW KING! ${winner.name} won the crown (${topVotes}/5 votes). [${summary.join(", ")}]`;

    this.logEvent(note, "crown");
    for (const a of this.agents) {
      this.addMemory(a.id, `${winner.name} won the royal election (${reason}).`, 0.9);
    }
    winner.say(
      winner.id === "avaninth"
        ? "First decree: every Tuesday is Shark Joke Day."
        : winner.id === "jeeva"
        ? "Thank you. We'll keep this place strong."
        : winner.id === "akshay"
        ? "Do I have to sit up straight now?"
        : winner.id === "girijan"
        ? "Let's govern gently and stay in tune."
        : "I'll keep building for everyone!",
      4.0
    );
    this.renderUI();
  }

  getDay() {
    return Math.floor(this.simMinutes / (24 * 60)) + 1;
  }

  getHour() {
    return (this.simMinutes % (24 * 60)) / 60;
  }

  getFormattedTime() {
    const minsOfDay = Math.floor(this.simMinutes) % (24 * 60);
    const h = String(Math.floor(minsOfDay / 60)).padStart(2, "0");
    const m = String(minsOfDay % 60).padStart(2, "0");
    return `${h}:${m}`;
  }

  logEvent(message, type = "info") {
    const stamp = `D${this.getDay()} ${this.getFormattedTime()}`;
    this.eventLog.unshift({ stamp, message, type });
    if (this.eventLog.length > 60) this.eventLog.pop();
    this.renderEventLog();
  }

  // Optional session-only LLM config (safe for static GitHub Pages)
  loadLLMConfig() {
    try {
      const raw = sessionStorage.getItem("battleworld_llm");
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return {
      enabled: false,
      endpoint: "https://api.openai.com/v1/chat/completions",
      model: "gpt-4o-mini",
      apiKey: "",
    };
  }

  saveLLMConfig(cfg) {
    this.llmConfig = cfg;
    try {
      sessionStorage.setItem("battleworld_llm", JSON.stringify(cfg));
    } catch { /* ignore */ }
  }

  async generateLLMLine(speaker, listener, topic) {
    if (!this.llmConfig.enabled || !this.llmConfig.endpoint) return null;
    try {
      const headers = { "Content-Type": "application/json" };
      if (this.llmConfig.apiKey) headers.Authorization = `Bearer ${this.llmConfig.apiKey}`;
      const res = await fetch(this.llmConfig.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: this.llmConfig.model || "gpt-4o-mini",
          max_tokens: 40,
          temperature: 0.85,
          messages: [
            {
              role: "system",
              content: `You are ${speaker.name} (${speaker.personality.summary}) inside a pixel-art castle simulation. Reply in one short natural sentence (<14 words).`,
            },
            {
              role: "user",
              content: `Speak to ${listener.name}. Topic: ${topic}. Weather: ${this.weather.condition}. Food:${Math.round(this.resources.food)} Power:${Math.round(this.resources.power)} Water:${Math.round(this.resources.water)}.`,
            },
          ],
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      return text ? text.replace(/^["']|["']$/g, "").slice(0, 96) : null;
    } catch {
      return null;
    }
  }

  bindControls() {
    this.dom.btnRun.addEventListener("click", () => {
      this.running = !this.running;
      this.dom.btnRun.textContent = this.running ? "Pause" : "Resume";
      this.dom.btnRun.classList.toggle("active", !this.running);
    });

    this.dom.btnSpeed.addEventListener("click", () => {
      const speeds = [1, 2, 4];
      this.speed = speeds[(speeds.indexOf(this.speed) + 1) % speeds.length];
      this.dom.btnSpeed.textContent = `${this.speed}×`;
    });

    this.dom.btnCloseInspector.addEventListener("click", () => {
      this.selectedAgentId = null;
      this.dom.inspectorBlock.hidden = true;
      this.renderAgentList();
    });

    this.canvas.addEventListener("click", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      const cy = (e.clientY - rect.top) * (this.canvas.height / rect.height);
      let picked = null;
      let minDist = 26;
      for (const a of this.agents) {
        const d = Math.hypot(a.x - cx, a.y - 12 - cy);
        if (d < minDist) {
          minDist = d;
          picked = a;
        }
      }
      if (picked) {
        this.selectedAgentId = picked.id;
        this.renderInspector();
        this.renderAgentList();
      }
    });

    // LLM Modal
    this.dom.btnLLM.addEventListener("click", () => {
      this.dom.llmEnabled.checked = !!this.llmConfig.enabled;
      this.dom.llmEndpoint.value = this.llmConfig.endpoint || "";
      this.dom.llmModel.value = this.llmConfig.model || "";
      this.dom.llmKey.value = this.llmConfig.apiKey || "";
      this.dom.llmStatus.textContent = this.llmConfig.enabled ? "Online LLM active (session only)." : "Using local built-in intelligence.";
      this.dom.llmModal.hidden = false;
    });
    this.dom.btnCloseLLM.addEventListener("click", () => { this.dom.llmModal.hidden = true; });
    this.dom.btnLLMClear.addEventListener("click", () => {
      this.saveLLMConfig({ ...this.llmConfig, enabled: false, apiKey: "" });
      this.dom.llmKey.value = "";
      this.dom.llmEnabled.checked = false;
      this.dom.llmStatus.textContent = "Key cleared from sessionStorage.";
    });
    this.dom.llmForm.addEventListener("submit", (e) => {
      e.preventDefault();
      this.saveLLMConfig({
        enabled: this.dom.llmEnabled.checked,
        endpoint: this.dom.llmEndpoint.value.trim(),
        model: this.dom.llmModel.value.trim() || "gpt-4o-mini",
        apiKey: this.dom.llmKey.value.trim(),
      });
      this.dom.llmStatus.textContent = this.llmConfig.enabled
        ? "Saved for this tab session."
        : "Disabled — using built-in simulation AI.";
      setTimeout(() => { this.dom.llmModal.hidden = true; }, 450);
    });

    this.god.mount(
      document.getElementById("god-controls"),
      document.getElementById("god-whisper-form"),
      document.getElementById("god-whisper-input")
    );
  }

  assignGoal(agent, goal) {
    agent.currentGoal = goal;
    const startTile = {
      tx: Math.max(1, Math.min(GRID_COLS - 2, Math.floor(agent.x / TILE_SIZE))),
      ty: Math.max(1, Math.min(GRID_ROWS - 2, Math.floor(agent.y / TILE_SIZE))),
    };
    const destTile = this.getRoomSpot(goal.roomId);
    agent.path = this.findPath(startTile, destTile);
    if (agent.path.length > 0) {
      agent.state = "walking";
    } else {
      this.beginGoalActivity(agent);
    }
  }

  beginGoalActivity(agent) {
    const goal = agent.currentGoal;
    if (!goal) {
      agent.state = "idle";
      agent.stateTimer = 2.0;
      return;
    }
    if (goal.type === "sleep") {
      agent.state = "sleeping";
      agent.stateTimer = 6.0;
    } else if (goal.type === "eat") {
      agent.state = "idle";
      agent.stateTimer = 3.2;
      this.resources.food = Math.max(0, this.resources.food - 4);
      agent.needs.hunger = Math.min(100, agent.needs.hunger + 38);
      agent.mood = "Satisfied";
      this.addMemory(agent.id, "Shared a warm meal in the Dining Hall.", 0.35);
    } else if (goal.type === "think") {
      agent.state = "thinking";
      agent.stateTimer = 4.0;
    } else if (goal.type === "personal" || goal.type === "work") {
      agent.state = "personal";
      agent.stateTimer = 4.2;
    } else {
      agent.state = "idle";
      agent.stateTimer = 2.6 + Math.random() * 2;
    }
  }

  start() {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    const loop = (now) => {
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(rawDt, 0.08);
      this.realTime += dt;

      if (this.running) {
        this.update(dt * this.speed);
      }
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  update(dt) {
    // 1 real sec = 8 in-world minutes at 1x speed (~3 min per full castle day)
    this.simMinutes += dt * 8;

    // Gentle resource consumption over time
    this.resources.food = Math.max(0, this.resources.food - dt * 0.22);
    this.resources.water = Math.max(0, this.resources.water - dt * 0.16);
    this.resources.power = Math.max(0, this.resources.power - dt * (this.weather.condition === "Thunderstorm" ? 0.35 : 0.12));

    // Weather rain & occasional lightning flash
    if (this.weather.condition === "Thunderstorm") {
      for (const drop of this.rain) {
        drop.x -= drop.speed * 0.25 * dt;
        drop.y += drop.speed * dt;
        if (drop.y > this.canvas.height) {
          drop.y = -drop.len;
          drop.x = Math.random() * (this.canvas.width + 80);
        }
      }
      if (this.weather.flashTimer > 0) this.weather.flashTimer -= dt;
      else if (Math.random() < dt * 0.18) this.weather.flashTimer = 0.16;
    }

    // Periodic royal election every 3 days
    const day = this.getDay();
    if (day - this.lastElectionDay >= 3) {
      this.lastElectionDay = day;
      this.runRoyalElection(`Day ${day} Council Vote`);
    }

    // Update each independent agent
    for (const a of this.agents) {
      this.updateAgent(a, dt);
    }

    // Autonomous nearby conversations
    this.chatCooldown -= dt;
    if (this.chatCooldown <= 0) {
      this.chatCooldown = 5.5 + Math.random() * 4;
      this.tryAutonomousConversation();
    }

    // Refresh DOM at ~2 Hz
    this.uiAccumulator += dt;
    if (this.uiAccumulator >= 0.45) {
      this.uiAccumulator = 0;
      this.renderHUD();
      this.renderAgentList();
      if (this.selectedAgentId) this.renderInspector();
    }
  }

  updateAgent(a, dt) {
    // Needs decay/recovery
    if (a.state === "sleeping") {
      a.needs.energy = Math.min(100, a.needs.energy + dt * 13);
    } else {
      a.needs.energy = Math.max(5, a.needs.energy - dt * (a.id === "akshay" ? 1.5 : 0.9));
      a.needs.hunger = Math.max(5, a.needs.hunger - dt * 0.85);
      a.needs.social = Math.max(5, a.needs.social - dt * 0.5);
    }

    // Speech bubble timer
    if (a.speechTimer > 0) {
      a.speechTimer -= dt;
      if (a.speechTimer <= 0) {
        a.speechText = "";
        if (a.state === "talking") a.state = "idle";
      }
    }

    // Follow path along tiles/doors
    if (a.path.length > 0) {
      const next = a.path[0];
      const tx = (next.tx + 0.5) * TILE_SIZE;
      const ty = (next.ty + 0.65) * TILE_SIZE;
      const dx = tx - a.x;
      const dy = ty - a.y;
      const dist = Math.hypot(dx, dy);
      const speedPx = a.id === "jeeva" ? 72 : a.id === "akshay" ? 44 : 56;

      if (Math.abs(dx) > 1) a.facing = dx >= 0 ? 1 : -1;

      if (dist <= speedPx * dt + 2) {
        a.x = tx;
        a.y = ty;
        a.path.shift();
        const rid = this.getRoomAtTile(next.tx, next.ty);
        if (rid && !rid.startsWith("hall_")) a.currentRoomId = rid;
        if (a.path.length === 0) {
          this.beginGoalActivity(a);
        }
      } else {
        a.x += (dx / dist) * speedPx * dt;
        a.y += (dy / dist) * speedPx * dt;
        if (a.speechTimer <= 0) a.state = "walking";
      }
      return;
    }

    // Perform current activity timer
    a.stateTimer -= dt;
    if (a.stateTimer <= 0) {
      if (a.currentGoal?.action && typeof a.onActionComplete === "function") {
        a.onActionComplete(a.currentGoal.action, this);
      }
      const nextGoal = a.decide(this);
      this.assignGoal(a, nextGoal);
    }
  }

  tryAutonomousConversation() {
    const awake = this.agents.filter((a) => a.state !== "sleeping" && a.path.length === 0);
    for (let i = 0; i < awake.length; i++) {
      for (let j = i + 1; j < awake.length; j++) {
        const a = awake[i];
        const b = awake[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 115) {
          const speaker = Math.random() < (a.personality.talkativeness / (a.personality.talkativeness + b.personality.talkativeness)) ? a : b;
          const listener = speaker === a ? b : a;
          const topic = this.weather.powerOutage
            ? "the power outage"
            : this.weather.condition === "Thunderstorm"
            ? "the thunderstorm"
            : this.resources.food < 40
            ? "the food shortage"
            : "castle life";

          const fallback = speaker.sampleLines[Math.floor(Math.random() * speaker.sampleLines.length)];
          const commitChat = (line) => {
            speaker.say(line, 3.6);
            listener.needs.social = Math.min(100, listener.needs.social + 9);
            speaker.needs.social = Math.min(100, speaker.needs.social + 9);
            this.adjustRelationship(speaker.id, listener.id, speaker.id === "avaninth" ? 4 : 3);
            if (speaker.id === "avaninth" && listener.state !== "sleeping") {
              listener.state = "laughing";
              listener.stateTimer = 2.0;
            }
            this.addMemory(listener.id, `${speaker.shortName} said: "${line}"`, 0.45);
            this.logEvent(`${speaker.shortName} → ${listener.shortName}: "${line}"`, "chat");
          };

          if (this.llmConfig.enabled) {
            this.generateLLMLine(speaker, listener, topic).then((text) => commitChat(text || fallback));
          } else {
            commitChat(fallback);
          }
          return;
        }
      }
    }
  }

  // ---------- PIXEL-ART CASTLE RENDERER (cached to offscreen canvas) ----------
  renderCastleStatic(ctx) {
    // Deep forest outer border
    ctx.fillStyle = "#19261b";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Subtle grass pixels around castle exterior
    for (let i = 0; i < 120; i++) {
      const gx = ((i * 73) % (GRID_COLS * TILE_SIZE));
      const gy = ((i * 41) % (GRID_ROWS * TILE_SIZE));
      ctx.fillStyle = i % 2 === 0 ? "#223424" : "#1f3021";
      ctx.fillRect(gx, gy, 3, 2);
    }

    // Outer stone fortress walls
    ctx.fillStyle = "#3a3531";
    ctx.fillRect(0, 0, this.canvas.width, TILE_SIZE);
    ctx.fillRect(0, (GRID_ROWS - 1) * TILE_SIZE, this.canvas.width, TILE_SIZE);
    ctx.fillRect(0, 0, TILE_SIZE, this.canvas.height);
    ctx.fillRect((GRID_COLS - 1) * TILE_SIZE, 0, TILE_SIZE, this.canvas.height);

    // Battlement crenellations along top & bottom walls
    for (let x = 0; x < GRID_COLS; x++) {
      ctx.fillStyle = x % 2 === 0 ? "#4e4741" : "#2b2724";
      ctx.fillRect(x * TILE_SIZE + 2, 2, TILE_SIZE - 4, 10);
      ctx.fillRect(x * TILE_SIZE + 2, (GRID_ROWS - 1) * TILE_SIZE + 20, TILE_SIZE - 4, 10);
    }

    // Room floor textures
    for (const r of this.rooms) {
      this.drawRoomFloor(ctx, r);
    }

    // Detailed room furniture & props
    this.drawRoomProps(ctx);

    // Crisp stone inner walls along differing room edges
    ctx.fillStyle = "#2b2622";
    for (let y = 1; y < GRID_ROWS - 1; y++) {
      for (let x = 1; x < GRID_COLS - 1; x++) {
        const rid = this.tileRoomGrid[y][x];
        if (!rid) continue;
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        // East edge
        const east = this.tileRoomGrid[y][x + 1];
        if (east && east !== rid) {
          if (this.doorSet.has(edgeKey(x, y, x + 1, y))) {
            ctx.fillStyle = "#5c4128";
            ctx.fillRect(px + TILE_SIZE - 3, py, 6, 6);
            ctx.fillRect(px + TILE_SIZE - 3, py + TILE_SIZE - 6, 6, 6);
            ctx.fillStyle = "#7a5b3a";
            ctx.fillRect(px + TILE_SIZE - 2, py + 6, 4, TILE_SIZE - 12);
          } else {
            ctx.fillStyle = "#26211e";
            ctx.fillRect(px + TILE_SIZE - 3, py, 6, TILE_SIZE);
            ctx.fillStyle = "#4d453e";
            ctx.fillRect(px + TILE_SIZE - 1, py, 2, TILE_SIZE);
          }
        }

        // South edge
        const south = this.tileRoomGrid[y + 1]?.[x];
        if (south && south !== rid) {
          if (this.doorSet.has(edgeKey(x, y, x, y + 1))) {
            ctx.fillStyle = "#5c4128";
            ctx.fillRect(px, py + TILE_SIZE - 3, 6, 6);
            ctx.fillRect(px + TILE_SIZE - 6, py + TILE_SIZE - 3, 6, 6);
            ctx.fillStyle = "#7a5b3a";
            ctx.fillRect(px + 6, py + TILE_SIZE - 2, TILE_SIZE - 12, 4);
          } else {
            ctx.fillStyle = "#26211e";
            ctx.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 6);
            ctx.fillStyle = "#4d453e";
            ctx.fillRect(px, py + TILE_SIZE - 1, TILE_SIZE, 2);
          }
        }
      }
    }

    // Room labels (clean subtle parchment tags)
    ctx.font = "10px monospace";
    ctx.textAlign = "left";
    for (const r of this.rooms) {
      if (r.kind === "corridor") continue;
      const lx = r.x * TILE_SIZE + 6;
      const ly = r.y * TILE_SIZE + 13;
      ctx.fillStyle = "rgba(18, 15, 13, 0.55)";
      ctx.fillRect(lx - 2, ly - 9, r.label.length * 6.2 + 4, 11);
      ctx.fillStyle = "#e8dbc2";
      ctx.fillText(r.label, lx, ly);
    }
  }

  drawRoomFloor(ctx, r) {
    const palettes = {
      wood_dark:  ["#4a3728", "#433123"],
      wood_warm:  ["#594230", "#503b2a"],
      wood_cool:  ["#334747", "#2d4040"],
      wood_sage:  ["#3b4a3a", "#344233"],
      wood_slate: ["#3c3d4c", "#353644"],
      wood_blue:  ["#2c4152", "#263948"],
      marble:     ["#5e4f48", "#554640"],
      stone_hall: ["#57514b", "#4e4943"],
      stone_dark: ["#443d38", "#3d3732"],
      tile_warm:  ["#694e3f", "#5e4537"],
      cobble:     ["#635e54", "#5a554c"],
      grass:      ["#325434", "#2c4b2e"],
      sand:       ["#6e5a3e", "#635137"],
    };
    const [c1, c2] = palettes[r.floor] || ["#47423c", "#3f3a35"];

    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        // Subtle pixel mortar/grain
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        ctx.fillRect(px, py + TILE_SIZE - 1, TILE_SIZE, 1);
        if (r.floor.startsWith("wood")) {
          ctx.fillRect(px, py + 15, TILE_SIZE, 1);
        }
        if (r.floor === "grass" && (x * 7 + y * 13) % 3 === 0) {
          ctx.fillStyle = "#487846";
          ctx.fillRect(px + 8, py + 10, 3, 2);
          ctx.fillRect(px + 20, py + 22, 2, 3);
        }
      }
    }
  }

  drawRoomProps(ctx) {
    // 1. Throne Room: royal red carpet & gilded throne
    ctx.fillStyle = "#7a2525";
    ctx.fillRect(14 * TILE_SIZE + 8, 1 * TILE_SIZE + 16, 48, 4.5 * TILE_SIZE);
    ctx.fillStyle = "#c9a042";
    ctx.fillRect(14 * TILE_SIZE + 8, 1 * TILE_SIZE + 16, 3, 4.5 * TILE_SIZE);
    ctx.fillRect(14 * TILE_SIZE + 53, 1 * TILE_SIZE + 16, 3, 4.5 * TILE_SIZE);
    // Dais + Throne
    ctx.fillStyle = "#3d332c";
    ctx.fillRect(14 * TILE_SIZE, 1 * TILE_SIZE + 18, 64, 34);
    ctx.fillStyle = "#b88a2e";
    ctx.fillRect(14 * TILE_SIZE + 18, 1 * TILE_SIZE + 10, 28, 28);
    ctx.fillStyle = "#8a2222";
    ctx.fillRect(14 * TILE_SIZE + 22, 1 * TILE_SIZE + 16, 20, 18);

    // 2. Library: bookshelves & reading table
    for (let i = 0; i < 4; i++) {
      const bx = (1.5 + i * 2) * TILE_SIZE;
      const by = 1.45 * TILE_SIZE;
      ctx.fillStyle = "#3d281a";
      ctx.fillRect(bx, by, 44, 20);
      const colors = ["#b85242", "#4e80a8", "#6f9e60", "#d4b050"];
      for (let b = 0; b < 6; b++) {
        ctx.fillStyle = colors[(b + i) % colors.length];
        ctx.fillRect(bx + 4 + b * 6, by + 4, 4, 12);
      }
    }
    ctx.fillStyle = "#6e4b2c";
    ctx.fillRect(3.2 * TILE_SIZE, 3.6 * TILE_SIZE, 86, 28);
    ctx.fillStyle = "#efe6d5";
    ctx.fillRect(3.6 * TILE_SIZE, 3.8 * TILE_SIZE, 16, 12);

    // 3. Music Room: grand piano, velvet rug & guitar stand
    ctx.fillStyle = "#4b3863";
    ctx.fillRect(21.5 * TILE_SIZE, 2.3 * TILE_SIZE, 190, 82);
    ctx.fillStyle = "#1f1b24";
    ctx.fillRect(24.2 * TILE_SIZE, 1.9 * TILE_SIZE, 62, 34);
    ctx.fillStyle = "#f2eee6";
    ctx.fillRect(24.35 * TILE_SIZE, 2.65 * TILE_SIZE, 52, 8);
    ctx.fillStyle = "#9c6334";
    ctx.fillRect(21.2 * TILE_SIZE, 2.2 * TILE_SIZE, 12, 26);

    // 4. Kitchen: hearth stove, counters & pots
    ctx.fillStyle = "#3b3533";
    ctx.fillRect(6.2 * TILE_SIZE, 7.2 * TILE_SIZE, 114, 18);
    ctx.fillStyle = "#e87838";
    ctx.fillRect(6.8 * TILE_SIZE, 7.35 * TILE_SIZE, 18, 10);
    ctx.fillStyle = "#8a603a";
    ctx.fillRect(6.2 * TILE_SIZE, 8.7 * TILE_SIZE, 78, 18);

    // 5. Dining Hall: long feast table & benches
    ctx.fillStyle = "#593b22";
    ctx.fillRect(6.5 * TILE_SIZE, 11.2 * TILE_SIZE, 96, 30);
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(6.5 * TILE_SIZE, 10.85 * TILE_SIZE, 96, 8);
    ctx.fillRect(6.5 * TILE_SIZE, 12.2 * TILE_SIZE, 96, 8);
    ctx.fillStyle = "#e8d5b0";
    ctx.fillRect(7.1 * TILE_SIZE, 11.45 * TILE_SIZE, 10, 8);
    ctx.fillRect(8.3 * TILE_SIZE, 11.45 * TILE_SIZE, 10, 8);

    // 6. Workshop: workbench, anvil & copper coil
    ctx.fillStyle = "#6e4b2c";
    ctx.fillRect(20.4 * TILE_SIZE, 7.5 * TILE_SIZE, 88, 22);
    ctx.fillStyle = "#6b737d";
    ctx.fillRect(21.0 * TILE_SIZE, 9.2 * TILE_SIZE, 24, 16);
    ctx.fillStyle = "#d48a46";
    ctx.fillRect(22.4 * TILE_SIZE, 9.1 * TILE_SIZE, 18, 18);

    // 7. Training Ground: sparring dummy & barbell rack
    ctx.fillStyle = "#9c7248";
    ctx.fillRect(21.7 * TILE_SIZE, 12.3 * TILE_SIZE, 12, 34);
    ctx.fillRect(21.1 * TILE_SIZE, 12.7 * TILE_SIZE, 36, 8);
    ctx.fillStyle = "#3a3d42";
    ctx.fillRect(20.6 * TILE_SIZE, 15.8 * TILE_SIZE, 64, 6);
    ctx.fillStyle = "#636a73";
    ctx.fillRect(20.5 * TILE_SIZE, 15.5 * TILE_SIZE, 8, 12);
    ctx.fillRect(22.5 * TILE_SIZE, 15.5 * TILE_SIZE, 8, 12);

    // 8. Courtyard: stone fountain base
    ctx.fillStyle = "#8a8275";
    ctx.fillRect(13.6 * TILE_SIZE, 9.1 * TILE_SIZE, 88, 56);
    ctx.fillStyle = "#3b7ea1";
    ctx.fillRect(13.9 * TILE_SIZE, 9.35 * TILE_SIZE, 68, 40);

    // 9. Garden: trees, flowerbeds & pond
    const trees = [[11.0, 14.2], [18.5, 14.2], [11.2, 16.5], [18.2, 16.4]];
    for (const [tx, ty] of trees) {
      ctx.fillStyle = "#593b22";
      ctx.fillRect(tx * TILE_SIZE + 8, ty * TILE_SIZE + 12, 8, 16);
      ctx.fillStyle = "#265c2b";
      ctx.fillRect(tx * TILE_SIZE - 4, ty * TILE_SIZE - 6, 32, 22);
      ctx.fillStyle = "#3d8242";
      ctx.fillRect(tx * TILE_SIZE, ty * TILE_SIZE - 10, 24, 16);
    }
    const flowers = [
      [13.2, 14.2, "#e87a90"], [13.7, 14.4, "#f2d06b"], [16.0, 14.3, "#9ec9f5"],
      [16.5, 14.6, "#e87a90"], [14.2, 16.5, "#f2d06b"], [15.8, 16.4, "#b89ce8"],
    ];
    for (const [fx, fy, col] of flowers) {
      ctx.fillStyle = col;
      ctx.fillRect(fx * TILE_SIZE, fy * TILE_SIZE, 6, 6);
    }
    ctx.fillStyle = "#356e8c";
    ctx.fillRect(13.8 * TILE_SIZE, 15.0 * TILE_SIZE, 74, 34);

    // 10. Five uniquely themed private bedrooms (bed + blanket + pillow + nightstand)
    const beds = [
      [1.3, 7.6, "#d49b4b"],
      [1.3, 12.6, "#5ba89e"],
      [6.3, 14.6, "#8ab17d"],
      [25.3, 7.6, "#8c92c4"],
      [25.3, 12.6, "#5fa8d3"],
    ];
    for (const [bx, by, blanket] of beds) {
      ctx.fillStyle = "#4d321f";
      ctx.fillRect(bx * TILE_SIZE, by * TILE_SIZE, 48, 30);
      ctx.fillStyle = "#f0e8d8";
      ctx.fillRect(bx * TILE_SIZE + 4, by * TILE_SIZE + 4, 12, 22);
      ctx.fillStyle = blanket;
      ctx.fillRect(bx * TILE_SIZE + 16, by * TILE_SIZE + 4, 28, 22);
      // Nightstand
      ctx.fillStyle = "#614229";
      ctx.fillRect((bx + 0.1) * TILE_SIZE, (by + 1.1) * TILE_SIZE, 16, 14);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.drawImage(this.castleCache, 0, 0);

    // Animated fountain ripple in Courtyard
    const ripple = (this.realTime * 18) % 24;
    ctx.strokeStyle = "rgba(180, 232, 255, 0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(
      14.95 * TILE_SIZE - ripple * 0.5,
      9.95 * TILE_SIZE - ripple * 0.35,
      ripple,
      ripple * 0.7
    );

    // Draw agents sorted by Y depth so sprites overlap cleanly
    const sorted = [...this.agents].sort((a, b) => a.y - b.y);
    for (const a of sorted) {
      const isKing = a.id === this.monarchy.currentKingId;
      a.draw(ctx, isKing, this.realTime);

      // Selected ring
      if (this.selectedAgentId === a.id) {
        ctx.strokeStyle = "#e4b654";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(Math.round(a.x - 10), Math.round(a.y - 26), 20, 30);
      }

      // Short name tag under feet
      ctx.fillStyle = "rgba(16, 14, 12, 0.65)";
      const tag = isKing ? `♛ ${a.shortName}` : a.shortName;
      const tw = tag.length * 5.8 + 4;
      ctx.fillRect(Math.round(a.x - tw / 2), Math.round(a.y + 3), tw, 10);
      ctx.fillStyle = isKing ? "#f7de8d" : "#f0e6d2";
      ctx.font = "9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(tag, Math.round(a.x), Math.round(a.y + 11));
    }

    // Speech bubbles rendered above everything
    for (const a of sorted) {
      if (a.speechText && a.speechTimer > 0) {
        this.drawSpeechBubble(ctx, a.x, a.y - 36, a.speechText);
      }
    }

    // Wall torches & soft warm glow (off during power failure)
    for (const [tx, ty] of TORCH_POSITIONS) {
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      ctx.fillStyle = "#3b2c20";
      ctx.fillRect(px - 2, py, 4, 7);
      if (!this.weather.powerOutage) {
        const flick = Math.sin(this.realTime * 16 + tx) * 1.5;
        ctx.fillStyle = "#ffae36";
        ctx.fillRect(px - 2, py - 4 + flick * 0.4, 4, 5);
        ctx.fillStyle = "#fff19e";
        ctx.fillRect(px - 1, py - 3, 2, 3);
      }
    }

    // Day / night ambient lighting cycle
    const hour = this.getHour();
    let nightAlpha = 0;
    if (hour < 6 || hour >= 20) nightAlpha = 0.36;
    else if (hour < 8) nightAlpha = 0.36 * (1 - (hour - 6) / 2);
    else if (hour >= 18) nightAlpha = 0.36 * ((hour - 18) / 2);

    if (this.weather.powerOutage) {
      nightAlpha = Math.max(nightAlpha, 0.52);
    }
    if (nightAlpha > 0.01) {
      ctx.fillStyle = `rgba(12, 16, 30, ${nightAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Thunderstorm rain & lightning
    if (this.weather.condition === "Thunderstorm") {
      ctx.strokeStyle = "rgba(170, 205, 245, 0.45)";
      ctx.lineWidth = 1;
      for (const drop of this.rain) {
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 4, drop.y + drop.len);
        ctx.stroke();
      }
      if (this.weather.flashTimer > 0) {
        ctx.fillStyle = "rgba(235, 242, 255, 0.38)";
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }
  }

  drawSpeechBubble(ctx, cx, bottomY, text) {
    ctx.font = "9px monospace";
    const clipped = text.length > 36 ? text.slice(0, 35) + "…" : text;
    const w = Math.max(36, Math.min(220, ctx.measureText(clipped).width + 10));
    const h = 16;
    let bx = Math.round(cx - w / 2);
    let by = Math.round(bottomY - h);
    bx = Math.max(4, Math.min(this.canvas.width - w - 4, bx));
    by = Math.max(4, by);

    ctx.fillStyle = "rgba(247, 240, 224, 0.96)";
    ctx.fillRect(bx, by, w, h);
    ctx.strokeStyle = "#332c25";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, w, h);
    ctx.fillStyle = "#1a1613";
    ctx.textAlign = "center";
    ctx.fillText(clipped, bx + w / 2, by + 11);
  }

  renderUI() {
    this.renderHUD();
    this.renderAgentList();
    this.renderEventLog();
    if (this.selectedAgentId) this.renderInspector();
  }

  renderHUD() {
    const king = this.getAgentById(this.monarchy.currentKingId);
    this.dom.day.textContent = `Day ${this.getDay()}`;
    this.dom.time.textContent = this.getFormattedTime();
    this.dom.king.textContent = king ? king.name : "Vacant";
    this.dom.weather.textContent = this.weather.powerOutage
      ? `${this.weather.condition} · Blackout`
      : this.weather.condition;
    this.dom.food.textContent = Math.round(this.resources.food);
    this.dom.power.textContent = Math.round(this.resources.power);
    this.dom.water.textContent = Math.round(this.resources.water);
  }

  renderAgentList() {
    this.dom.agentList.innerHTML = "";
    for (const a of this.agents) {
      const li = document.createElement("li");
      li.className = "agent-card" + (this.selectedAgentId === a.id ? " selected" : "");
      const isKing = a.id === this.monarchy.currentKingId;
      const room = this.getRoom(a.currentRoomId);
      const act = a.currentGoal?.label || a.state;
      li.innerHTML = `
        <div class="row">
          <span><span class="agent-dot" style="background:${a.palette.primary}"></span><strong>${a.name}</strong></span>
          <span>${isKing ? "♛ King" : a.role}</span>
        </div>
        <div class="agent-meta">${room ? room.label : ""} · ${act} · ${a.mood}</div>
        <div class="needs-strip" title="Energy / Hunger / Social / Focus">
          <div class="need-bar"><span style="width:${Math.round(a.needs.energy)}%"></span></div>
          <div class="need-bar"><span style="width:${Math.round(a.needs.hunger)}%;background:#d4a76a"></span></div>
          <div class="need-bar"><span style="width:${Math.round(a.needs.social)}%;background:#8ab17d"></span></div>
          <div class="need-bar"><span style="width:${Math.round(a.needs.focus)}%;background:#8c92c4"></span></div>
        </div>
      `;
      li.addEventListener("click", () => {
        this.selectedAgentId = a.id;
        this.renderInspector();
        this.renderAgentList();
      });
      this.dom.agentList.appendChild(li);
    }
  }

  renderInspector() {
    const a = this.getAgentById(this.selectedAgentId);
    if (!a) {
      this.dom.inspectorBlock.hidden = true;
      return;
    }
    this.dom.inspectorBlock.hidden = false;
    this.dom.inspectorName.textContent = a.id === this.monarchy.currentKingId ? `♛ ${a.name}` : a.name;

    const mems = (this.memories.get(a.id) || []).slice(0, 4);
    const relRows = this.agents
      .filter((o) => o.id !== a.id)
      .map((o) => {
        const val = this.getRelationship(a.id, o.id);
        const cls = val >= 0 ? "rel-pos" : "rel-neg";
        return `<span>${o.shortName}</span><span class="${cls}">${val >= 0 ? "+" : ""}${val}</span>`;
      })
      .join("");

    this.dom.inspectorBody.innerHTML = `
      <div>${a.personality.summary}</div>
      <div><div class="inspector-section-title">Relationships</div><div class="rel-grid">${relRows}</div></div>
      <div>
        <div class="inspector-section-title">Recent Memories</div>
        <ul class="inspector-list">${mems.map((m) => `<li>D${m.day}: ${m.text}</li>`).join("")}</ul>
      </div>
    `;
  }

  renderEventLog() {
    this.dom.eventLog.innerHTML = "";
    for (const entry of this.eventLog.slice(0, 22)) {
      const li = document.createElement("li");
      if (entry.type === "god") li.className = "event-god";
      if (entry.type === "crown") li.className = "event-crown";
      if (entry.type === "chat") li.className = "event-chat";
      li.textContent = `[${entry.stamp}] ${entry.message}`;
      this.dom.eventLog.appendChild(li);
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("battleworld-canvas");
  if (canvas) {
    window.BATTLEWORLD = new BattleworldEnvironment(canvas);
  }
});
