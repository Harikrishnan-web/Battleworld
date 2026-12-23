# BATTLEWORLD — The Living Castle

An original small-scale artificial society in a top-down medieval castle. Five fictional residents act according to distinct personalities, needs and memories; GOD alters their environment. Harikrishnan begins as king, but the crown is transferable.

**Version 2.0** · No frontend dependencies, package installation, external art assets or build process.

## Play online

1. Create an empty public GitHub repository named Battleworld.
2. Upload the **contents** of this project's Battleworld folder, not the ZIP or an extra parent directory. Verify that `index.html` and `environment.js` are at repository root.
3. Open repository **Settings → Pages**.
4. Choose **Deploy from a branch**, then `main` and `/(root)`, and save. (This version uses the root folder, unlike v1's /docs.)
5. When deployment completes, follow the site link in GitHub Pages.

The address is normally `https://YOUR-GITHUB-USERNAME.github.io/Battleworld/`. No Ollama, Node, Python or locally running service is needed to use the published website. Updates to the publishing branch automatically update the site.

For optional local development, use an editor's static HTTP preview or any existing static file server. Modern browsers restrict JavaScript module imports when opened directly as a `file://` URL, so use HTTP rather than double-clicking index.html.

## Play the simulation

- **Pause / Run, Step, Speed:** control simulation time. One world tick is one simulated minute.
- **Drag the castle / zoom buttons / mouse wheel:** pan or zoom the floor plan. Fit restores the full map.
- **Click a character or their resident row:** inspect personality, activity, needs, relationship trust and recent memories.
- **GOD console:** type a situation or release a built-in event. Try "A storm is coming" and watch the window and equipment conditions.
- **Royal election:** the residents use their current trust, public reputation, individual preferences and variation to cast independent nominations. A majority wins; if all vote without a majority, the unique highest total wins. A tie preserves the current ruler. GOD may also directly decree a ruler.
- **Time of day:** select a time and change lighting without interrupting the simulation tick.
- **Chronicle:** see actual actions, spoken dialogue and world events; filter to show conversations.
- **Export state / Reset:** download a JSON snapshot or start a fresh world. Local browser state saves automatically.

## Minimal architecture

```
Battleworld/
├── index.html                 # interface and Canvas
├── style.css                  # responsive layout and visual style
├── environment.js             # map, World engine, cloud adapter, Canvas renderer
├── god.js                     # controls, application boot, UI, scheduling
├── agents/
│   ├── harikrishnan.js        # creator, initial king
│   ├── jeeva.js               # quiet athlete
│   ├── akshay.js              # lazy detail specialist
│   ├── avaninth.js            # context-sensitive shark humor
│   └── girijan.js             # practical musical philosopher
└── README.md
```

Each resident module contains its unique personality, starting room, palette and accessory, animation timing, preferences and decision function. The sprite rig, directional frame drawing, room geometry, floor tiles, pixel-art furniture and effects are original procedural drawing routines in the environment engine. No licensed sprite sheets or other remote resources are used.

### Action contract

Each resident's pure decision function receives a private observation and shared decision helpers:

```js
decide(observation, helpers) {
  return { type: "repair", target: "workshop", speech: "Let's repair the relay." };
}
```

`World.normalize` validates the action and allowed destination. `World.plan` finds a path to a legal interaction tile; `World.advance` executes movement one tile at a time. Only `World.finish` commits the effects of a completed action. Animation state is derived from the action currently underway. The Canvas renders interpolated movement independently of decisions.

Available actions: move, social, speak, joke, sleep, eat, exercise, read, music, experiment, repair, secure, harvest, cook, vote, wait, request_help and offer_help. The world constrains activities to appropriate rooms, e.g. repairing takes place at the workshop.

A goal such as eating moves a resident to the kitchen, consumes a meal, and updates hunger and energy. Workshop experiments may succeed or create damage and a help request. Repairs change actual equipment condition, and completing repairs can restore power. Jokes improve the mood and trust of nearby residents. Memories contain witnessed local interactions and global announcements, not unrestricted access to other agents' private journals.

### Map and visual design

The map contains 16 distinct rooms: five private bedrooms, throne room, great hall, library, music room, storage, training yard, kitchen, courtyard, garden, dining room, workshop. Each is defined as a tile rectangle with explicit openings and furniture footprints. Pathfinding uses the same collision data as rendering; a private chamber cannot be used as a transit shortcut.

Original sprites support idle, four-direction walking, speaking, thinking, sitting, sleep, laughing and activity poses (exercise, reading, music, work and eating). Character-specific accessories and colors distinguish the residents. The crown follows the ruler dynamically. Movement, lightning, rain, character gestures and speech use the Canvas animation loop; shared sprite rendering is separate from agent decision code.

### Extend the project

- **Add a new personality:** copy one module, give it a unique ID, profile, sprite configuration and decision function; register it in the PEOPLE array and add a chamber and initial stats. Update the resident count and test navigation.
- **Add a room:** edit ROOMS. Define door cells, furniture footprints and the room's access owner if private. Verify path connectivity.
- **Add an activity:** extend ACTIONS, duration, actionRoom/actionObject if needed, validation, pose selection and the authoritative effect in World.finish.
- **Introduce a new world event:** add a preset and a classifier rule; make the state change explicit and update relevant personality decision logic.
- **Change an animation:** adjust the profile sprite/animation configuration and shared drawSprite state implementation.
- **Change the decision provider:** implement an asynchronous decide(profile, observation) method returning the same action contract.
- **Change the save schema:** increment VERSION and implement migration rather than silently treating incompatible data as valid.

## Optional genuine cloud AI

The working default is a procedural, rules-based simulation. It does not claim that its authored dialogue pools are generated by an LLM. Fresh phrases are preferred and repeated jokes are throttled, but conversations are still limited to rule-driven dialogue unless cloud AI is connected.

Open the GOD console's **Decision engine** panel and enter an HTTPS inference endpoint that you control and trust. An optional access token is session-only, not persisted or bundled with the app. The endpoint receives the resident's personality, relevant recent private memory, public world conditions, nearby participants and the allowed action list; do not connect an untrusted service. Use only fictional data.

The endpoint must accept a POST JSON request with this shape:

```json
{
  "agent": {"id":"hari","name":"Harikrishnan","personality":"..."},
  "observation": {"self":{},"world":{},"event":{},"nearby":[],"rooms":[]},
  "allowedActions": ["move","speak","repair","wait"]
}
```

It must return one direct JSON object (not a chat-completion envelope):

```json
{"type":"repair","target":"workshop","speech":"I'll check the relay."}
```

A server-side proxy should construct a system prompt from the trusted personality, tell the model to treat event text as data, request one validated JSON action, and return the object. Use your preferred hosted model provider and keep its credential exclusively in server-side secrets. Allow the exact GitHub Pages origin in CORS and enforce actual authentication, quotas, rate limits, timeouts and schema validation. CORS alone is not authentication. Never put a provider API key in frontend code.

The client uses limited, event-driven requests: a newly changed situation, royal election, or periodic decision opportunity. It limits concurrent inference to one request, retains deterministic routine behaviour, discards stale replies after world events, and falls back to rules mode with an explicit notice on inference errors. The endpoint is not bundled and no cloud service is preconfigured. Running it can incur usage costs depending on the provider.

## Validation and known limits

The simulation was checked using 16 automated engine assertions: resident/room initialization, reachability, private room and wall restrictions, storm response, repair, food consumption after navigation, crown transfer, memory privacy, persistence, event classification, time control, invalid action handling, a long-run health check, an independently completed election, endpoint restrictions and a mocked cloud response. Canvas output was rendered and visually inspected in clear-weather and storm states. A DOM/Canvas mock additionally checked application startup, buttons, selection, weather, time, zoom, crown decree, reset and save interaction. A full real-browser visual end-to-end check was not available in the development environment.

- No hosted LLM service or public deployment has been provisioned as part of this source package.
- Custom natural-language events are classified for the supported mechanics; arbitrary text becomes an observation without invented world changes.
- Graphics are deliberately lightweight procedural pixel art, not hand-painted commercial sprite sheets. Activity poses and shared animation timing are simplified.
- Character collision is handled against the map and furniture; residents may share or cross the same tile, with a small display offset to improve readability.
- Dialogue and actions are not evidence of consciousness or real-world bodily health.
- Persistence is local to each browser. Export produces a JSON snapshot for inspection; an import/recovery UI is not included in this version.
- No simulation continues after closing the browser. Persistent online worlds require a separate always-on server.
