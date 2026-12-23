// BATTLEWORLD — GOD Controller
// Lets the human observer introduce storms, blackouts, shortages, feasts, elections, and omens.

export class GodController {
  constructor(env) {
    this.env = env;
    this.actions = [
      { id: "thunderstorm", label: "Thunderstorm", danger: true,  run: () => this.triggerThunderstorm() },
      { id: "power_fail",   label: "Power Failure", danger: true, run: () => this.triggerPowerFailure() },
      { id: "shortage",     label: "Shortage",      danger: true, run: () => this.triggerShortage() },
      { id: "calm",         label: "Calm / Feast",  danger: false, run: () => this.restoreCalm() },
      { id: "election",     label: "Call Election", danger: false, run: () => this.callElection() },
      { id: "spark",        label: "Chaos Spark",   danger: true, run: () => this.triggerRandomCrisis() },
    ];
  }

  mount(container, whisperForm, whisperInput) {
    if (container) {
      container.innerHTML = "";
      for (const action of this.actions) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = action.label;
        if (action.danger) btn.classList.add("danger");
        btn.addEventListener("click", () => {
          action.run();
          this.env.renderUI();
        });
        container.appendChild(btn);
      }
    }

    if (whisperForm && whisperInput) {
      whisperForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = whisperInput.value.trim();
        if (!text) return;
        this.broadcastOmen(text);
        whisperInput.value = "";
        this.env.renderUI();
      });
    }
  }

  triggerThunderstorm() {
    this.env.weather.condition = "Thunderstorm";
    this.env.weather.intensity = 1;
    this.env.weather.flashTimer = 0.25;
    for (const a of this.env.agents) {
      a.needs.focus = Math.max(10, a.needs.focus - 10);
      a.mood = a.id === "girijan" ? "Reflective" : a.id === "avaninth" ? "Dramatic" : "Alert";
      this.env.addMemory(a.id, "Heard thunder shake the castle walls.", 0.65);
    }
    this.env.logEvent("GOD summoned a violent thunderstorm over BATTLEWORLD.", "god");
  }

  triggerPowerFailure() {
    this.env.weather.powerOutage = true;
    this.env.resources.power = Math.max(0, this.env.resources.power - 38);
    for (const a of this.env.agents) {
      a.mood = a.id === "akshay" ? "Annoyed" : "Concerned";
      this.env.addMemory(a.id, "Torches and relays died in a sudden power failure.", 0.8);
      if (a.id === "harikrishnan") a.say("Who tripped the main breaker?!", 3.6);
      if (a.id === "avaninth") a.say("Darkness! Perfect time for a loan-shark joke.", 3.8);
    }
    this.env.logEvent("GOD triggered a castle-wide power failure (-38 Power).", "god");
  }

  triggerShortage() {
    this.env.resources.food = Math.max(0, this.env.resources.food - 32);
    this.env.resources.water = Math.max(0, this.env.resources.water - 26);
    for (const a of this.env.agents) {
      a.needs.hunger = Math.max(10, a.needs.hunger - 18);
      this.env.addMemory(a.id, "Discovered castle food and water stores ran low.", 0.8);
    }
    this.env.logEvent("GOD caused a supply shortage (-32 Food, -26 Water).", "god");
  }

  restoreCalm() {
    this.env.weather.condition = "Clear";
    this.env.weather.intensity = 0;
    this.env.weather.powerOutage = false;
    this.env.resources.food = Math.min(100, this.env.resources.food + 28);
    this.env.resources.power = Math.min(100, this.env.resources.power + 32);
    this.env.resources.water = Math.min(100, this.env.resources.water + 25);
    for (const a of this.env.agents) {
      a.mood = a.id === "avaninth" ? "Amused" : "Relieved";
      a.needs.energy = Math.min(100, a.needs.energy + 12);
      this.env.addMemory(a.id, "Skies cleared and a warm feast refilled the pantry.", 0.6);
    }
    this.env.logEvent("GOD restored clear skies and blessed the castle stores.", "crown");
  }

  callElection() {
    this.env.runRoyalElection("GOD Decree");
  }

  triggerRandomCrisis() {
    const roll = Math.random();
    if (roll < 0.34) this.triggerThunderstorm();
    else if (roll < 0.67) this.triggerPowerFailure();
    else this.triggerShortage();
  }

  broadcastOmen(message) {
    this.env.logEvent(`GOD whispered: "${message}"`, "god");
    for (const a of this.env.agents) {
      this.env.addMemory(a.id, `Heard a skyward omen: "${message}"`, 0.9);
      a.state = "thinking";
      a.stateTimer = 2.0;
    }
    const reactor = this.env.agents[Math.floor(Math.random() * this.env.agents.length)];
    if (reactor) {
      reactor.say(
        reactor.id === "avaninth"
          ? "Did the sky just talk? Hope it wasn't a shark."
          : reactor.id === "jeeva"
          ? "We heard it. Stay calm."
          : "Did everyone else hear that?",
        3.6
      );
    }
  }
}
