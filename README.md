# BATTLEWORLD

A small, original multi-agent castle simulation. Five fictional residents live in a large 2D castle; the user acts as GOD, introducing situations without dictating the residents' actions. Harikrishnan begins as king. Three matching nominations can elect another ruler, or GOD can issue a decree.

## Play

### Free browser mode
No API key, dependencies or account required.
Install Node.js 20+ and run:

```bash
npm start
```

Open http://127.0.0.1:8080. Press **Run** or **Step**, inspect a resident, and introduce an event such as "A storm is coming." The rules engine uses each resident's distinct behaviour, world conditions and memories. It is procedural simulation, not an LLM. A custom text event becomes a shared observation; only supported event keywords change modeled physical conditions.

### Local generative AI mode
Install [Ollama](https://ollama.com/) from its official site. Download a model (for example `ollama pull llama3.2`), make sure Ollama is running, and start Battleworld as above. Select **Local AI · Ollama** in the GOD console. Each turn calls the local model with that resident's personality, observation and private recent memories. The model proposes one action and optional dialogue; the environment validates and applies it. If the model fails, simulation pauses rather than pretending the output was generated.

The model's hardware requirements and response time vary. You can set `OLLAMA_MODEL` to another installed model and optionally configure `OLLAMA_URL`. The Node server binds to loopback only; don't expose it publicly without adding authentication, rate limits and appropriate security controls. No API secrets live in client code.

On Windows PowerShell, for example:

```powershell
$env:OLLAMA_MODEL = "llama3.2"
npm start
```

## Deploy the browser version on GitHub Pages

1. Create a public repository named `Battleworld`.
2. Push this entire project to its `main` branch. Include the hidden `.github` directory.
3. In GitHub, open repository **Settings → Pages**. Under Build and deployment select **Deploy from a branch**; choose `main` and `/docs`; save.
4. GitHub Pages publishes the static front end. Updates pushed to `main` publish automatically once Pages is configured.

GitHub Pages runs the browser rules engine only. It cannot run the Node/Ollama backend. Run locally for the generative model, or implement an authenticated separate hosted backend in a future release. Never place secret keys in the published `docs` folder.

## Architecture

```
Battleworld/
├── docs/                       # deployable static frontend
│   ├── index.html
│   ├── style.css
│   └── src/
│       ├── agents/              # independent resident modules
│       │   ├── harikrishnan.js
│       │   ├── jeeva.js
│       │   ├── akshay.js
│       │   ├── avaninth.js
│       │   ├── girijan.js
│       │   ├── shared.js
│       │   └── index.js
│       ├── world/
│       │   ├── map.js           # castle geometry, adjacency and room routing
│       │   ├── events.js        # GOD event interpretation and state patches
│       │   └── engine.js        # authoritative state, turns, memories, crown
│       ├── brain/index.js       # swappable rule/model brain contract
│       └── ui/app.js            # rendering and controls
├── server/index.js              # optional local model proxy/static server
├── tests/world.test.js           # simulation regression tests
└── .github/workflows/ci.yml      # test on every push and PR
```

The contract is `brain.decide(agent, observation, random) -> {type,speech,target}`. Agent modules propose actions without mutating the environment; `world/engine.js` alone commits actions and changes state. Each resident receives the public world/event state, local occupants, and their own memory. Global event descriptions are observed by everyone by design. Conversations, resident reactions and actions are recorded for the relevant room and actor. Tokens move one adjacent room per turn, and private rooms are not transit corridors.

### Extension guide
- **Add a resident:** create a module in `agents/`, register it in `agents/index.js`; add their chamber and start location to `world/map.js`. Update UI counts and tests.
- **New world mechanics:** add a state field and event patch, and a validated action in the world engine. Add resident behaviour and tests.
- **Replace the AI:** implement the brain interface, validate outputs, and keep credentials on a server.
- **Upgrade saves:** increment the schema version and add an explicit migration before loading old states. Version 1 saves automatically in localStorage; state can be exported as JSON. Import is not yet implemented.
- **Change the castle:** edit room coordinates; the map and movement use the same room data. 
- **CI:** `npm test` runs Node's built-in tests; GitHub Actions runs tests on pushes and pull requests.

## Scope of v1
The castle is a grid-based 2D floor plan with live tokens, not a full sprite or physics game. Weather, equipment damage, power, food, windows, energy, mood, memories, and succession are simulated, not real bodily experiences. Food inventory is modeled, but consumption/production economy is not yet implemented. The rules mode uses authored decisions and dialogue pools, not free-form reasoning; the local LLM mode generates decisions when configured. The app only runs while the browser is open and active. Browser storage is local to the browser and origin. The fictional personalities are user-provided creative character descriptions, not claims about real people.
