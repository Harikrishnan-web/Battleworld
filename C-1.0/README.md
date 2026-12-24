# BATTLEWORLD · Living Society v3.0

An original top-down castle simulation with five distinct fictional residents, each with personal needs, individual decisions, relationships, memories, and animated sprites. GOD introduces situations; the residents discuss them, make commitments and carry them out through the physical world. Harikrishnan is the initial king, not a permanent ruler.

## Launch on GitHub Pages

1. Extract this archive. Create or open a public GitHub repository named Battleworld.
2. Upload the **contents** of the project (index.html, style.css, environment.js, god.js, agents/, brain-worker.js, README.md) to the repository root. Commit the changes.
3. Settings → Pages → Source: Deploy from a branch → main → / (root) → Save.
4. Open the published link, usually https://YOUR-USERNAME.github.io/Battleworld/. If replacing an earlier version, reload after Pages finishes deploying.

The default browser society runs entirely online from the published static assets, with no Ollama, local server, installation or third-party runtime required. Don't double-click index.html: browsers normally block ES modules on file URLs. For local development only, serve the directory over HTTP.

## Watch the society

The first morning begins with all five residents in the great hall. They take turns responding to earlier speakers, and agree on tasks. Afterward they go about their lives, moving through the castle and doing their preferred activities. Later conversations emerge from shared conditions and social needs. Nearby residents also exchange shorter greetings and replies. Their trust, moods and social needs change through interaction.

- Harikrishnan: inventor, creative problem solver, initially king; experiments can fail and create a request for help.
- Jeeva: quiet athlete, socially perceptive, concise, acts rather than talking constantly.
- Akshay Khanna: prefers rest; sometimes detects overlooked details and offers an efficient fix.
- Avaninth Sugunan: clever shark jokes; laughter affects nearby residents' mood and trust.
- Girijan: musical, philosophical, practical mediator and problem solver.

Try GOD → Thunderstorm. Watch residents gather, Jeeva commit to securing the windows, then physically walk to the window and close it. Other residents consider repairs; stormwater can damage unsecured equipment. Food shortage affects food stocks; cooking requires produce. Equipment failure can be repaired. An election uses residents' trust and reputation rather than a permanently assigned crown. Free-text events map to supported mechanics; an unknown event is a shared observation, not arbitrary new physics.

Click a sprite or resident card to inspect their current goal, hunger, energy, mood, social need, trust, and witnessed recent memories. Pause, step, change speed, pan and zoom the map, read the conversation transcript and agreed actions, and examine the full chronicle. State is saved to browser storage. Reset starts a new world. Export downloads a JSON snapshot (no import UI). v3 has a new save key, so old v2 saves are not overwritten or migrated.

## Minimal source structure

    index.html             interface
    style.css              layout and controls
    environment.js         world, pathfinding, meetings, action rules, renderer, cloud client
    god.js                 GOD controls, app startup, UI and animation loop
    agents/
      harikrishnan.js       personality, decisions, conversation, sprite configuration
      jeeva.js
      akshay.js
      avaninth.js
      girijan.js
    brain-worker.js         optional hosted inference adapter (not needed for browser mode)
    README.md

Each agent exports a profile with its own personality, palette, accessory, animation settings, decide(observation, helpers), and converse(observation, helpers). Both routine actions and conversation decisions produce small validated action objects. World.plan computes physical paths; World.finish applies authoritative effects. Conversation state stores invitations, co-located speakers, addressed turns, transcript, commitments, and completion. An agent who promises a safety action can immediately depart the discussion to do it. The sprite renderer is shared to avoid duplicated animation code, while each resident's appearance and animation parameters live in their own module.

## Optional real online LLM inference

The built-in browser society is a **rules-based simulation**, not an LLM. It uses authored, context-sensitive dialogue and can work without an AI account. For fresh model-generated dialogue and selected individual decisions, deploy the included Worker. GitHub Pages cannot safely run private AI credentials or server-side inference directly.

The following Cloudflare Workers AI setup is optional and requires your own Cloudflare account. It can incur usage costs. No active hosted model or access token is supplied in this archive. Read [Workers AI bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/) and [rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) for provider setup.

- Create a Worker and use brain-worker.js as its source (ES module).
- Bind Workers AI as AI.
- Create a rate-limit binding named BW_LIMIT: e.g. 20 requests per 60 seconds for a single shared key. The binding is a guard, not a hard global spend cap; configure account-level limits/monitoring too.
- Set variable ALLOWED_ORIGIN to the exact origin of your published site, e.g. https://YOUR-USERNAME.github.io (no slash and no repository path).
- Create a long random BW_ACCESS_TOKEN as a server-side secret. Do not commit this token or any private API key to GitHub.
- Deploy the Worker. In BATTLEWORLD's Decision engine panel, enter the Worker HTTPS URL and this access token. The token is held in memory for the current page session. The next exchange verifies the connection. The public static site is accessible to anyone, but only viewers with a valid token can consume your model quota.
- The default model is @cf/meta/llama-3.1-8b-instruct; set AI_MODEL (Worker variable) to another model supporting the same JSON response format if desired.

Worker request format:

    {purpose: "conversation" | "action", agent: {id, name, personality},
     observation: {...}, allowedActions: [...]}

Response format:

    {"type":"repair","target":"workshop","speech":"I'll check the relay.",
     "stance":"offer","to":"akshay"}

The Worker supplies trusted character descriptions and asks the model for one schema-constrained action. The browser validates and applies it, never arbitrary code. During council turns, only one inference is pending; routine decisions for other residents can continue. Failure or timeout explicitly returns to browser rules. Short proximity greetings are always lightweight rule-based exchanges. The transcript labels cloud and rules speakers distinctly. Model output is not proof of awareness or consciousness.

## Upgrade safely

- Add a personality by copying an agent module, registering it in PEOPLE and the map/stat definitions; extend the meeting seat layout if adding more than five.
- Add an environmental event in EVENTS and classify(), define its state changes and add agent responses.
- Add an action to ACTIONS, duration, validation, room mapping, and World.finish. Adapt the cloud worker schema.
- Modify sprites per agent or shared drawSprite. Keep animation separate from decision state.
- Add a model provider implementing decide(profile, observation) and converse(profile, observation). Keep credentials on the backend.
- If modifying save structure, bump VERSION or implement an explicit migration.

## Known limits

This is a browser-hosted simulation, not an always-on multiplayer server. Closing the browser pauses the world. Each browser has its own world and save. Sprites are original procedural pixel art and may overlap on walking tiles. Custom events have physical effects only when recognized by existing rules. The optional cloud adapter requires deployment and real provider testing with your account. The project does not claim human consciousness, actual bodily health or a self-running online service.
