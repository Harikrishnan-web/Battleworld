# BATTLEWORLD · Autonomous Society v4.0

An original top-down castle simulation with five distinct fictional residents, each with personal needs, individual decisions, relationships, memories, and animated sprites. GOD introduces situations; the residents discuss them, make commitments and carry them out through the physical world. Harikrishnan is the initial king, not a permanent ruler.

## Launch on GitHub Pages

1. Extract this archive. Create or open a public GitHub repository named Battleworld.
2. Upload the **contents** of the project (index.html, style.css, environment.js, god.js, agents/, brain-worker.js, README.md) to the repository root. Commit the changes.
3. Settings → Pages → Source: Deploy from a branch → main → / (root) → Save.
4. Open the published link, usually https://YOUR-USERNAME.github.io/Battleworld/. If replacing an earlier version, reload after Pages finishes deploying.

The default browser society runs entirely online from the published static assets, with no Ollama, local server, installation or third-party runtime required. Don't double-click index.html: browsers normally block ES modules on file URLs. For local development only, serve the directory over HTTP.

## Watch the society

The residents begin at separate places in the castle. No meeting is scheduled at startup or automatically by GOD. Each personality independently chooses an activity and can propose a meeting when its own needs, goals, relationships or world circumstances make that useful. The caller chooses the topic, location, and specific invitees. Each invited resident receives the message and decides whether to accept, decline, or defer to finish an important job. They physically walk to the selected room if they accept. A meeting can be just two people or a larger group.

During a discussion, participants individually decide whether they have a useful contribution. The previous speaker may address a specific person; nobody is forced to speak in a fixed sequence or to attend every meeting. They may listen, disagree, commit to an action, leave to fulfill their needs or conclude the discussion. All five personalities implement their own meeting initiative, invitation policy, and speaking priorities.

The speaking floor is exclusive: only one speech bubble is visible at a time. Each line stays for at least about 5 seconds, longer for longer sentences. A fixed reading clock is separate from movement speed, so 2× or 4× movement does not speed up the dialogue. The full untruncated current sentence appears above the map, and the transcript plus invitation decisions remain below it. Ordinary spoken activity also respects the shared floor.

- Harikrishnan: inventor, creative problem solver, initially king; experiments can fail and create a request for help.
- Jeeva: quiet athlete, socially perceptive, concise, acts rather than talking constantly.
- Akshay Khanna: prefers rest; sometimes detects overlooked details and offers an efficient fix.
- Avaninth Sugunan: clever shark jokes; laughter affects nearby residents' mood and trust.
- Girijan: musical, philosophical, practical mediator and problem solver.

Try GOD → Thunderstorm. Watch residents decide whether to gather or respond directly. Jeeva may go straight to the windows, while others may call a discussion or work on repairs. Stormwater can damage unsecured equipment. Food shortage affects food stocks; cooking requires produce. Equipment failure can be repaired. An election uses residents' trust and reputation rather than a permanently assigned crown. Free-text events map to supported mechanics; an unknown event is a shared observation, not arbitrary new physics.

Click a sprite or resident card to inspect their current goal, hunger, energy, mood, social need, trust, and witnessed recent memories. Pause, step, change speed, pan and zoom the map, read the conversation transcript and agreed actions, and examine the full chronicle. State is saved to browser storage. Reset starts a new world. Export downloads a JSON snapshot (no import UI). v4 has a new save key, so old v2/v3 saves are not overwritten or migrated.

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

Each agent exports a profile with its own personality, palette, accessory, animation settings, decide(observation, helpers), and converse(observation, helpers), initiative(observation, helpers), acceptInvite(observation, helpers, invitation), interrupt(observation, helpers), and speakBid(observation, helpers). The initiative can return a call_meeting action with its own topic, room, invitees, and message. Both routine actions and conversation decisions produce small validated action objects. World.plan computes physical paths; World.finish applies authoritative effects. Conversation state stores the initiator, invitation responses, chosen venue, physical arrival, addressed turns, transcript, commitments, and completion. Agents may leave to satisfy needs or act on urgent tasks. The world coordinates one formal meeting at a time to keep the conversation readable. The sprite renderer is shared to avoid duplicated animation code, while each resident's appearance and animation parameters live in their own module.

## Optional real online LLM inference

The built-in browser society is a **rules-based simulation**, not an LLM. It uses authored, context-sensitive dialogue and can work without an AI account. For fresh model-generated dialogue, autonomous meeting proposals at model decision opportunities, and independently evaluated invitation responses, deploy the included Worker. GitHub Pages cannot safely run private AI credentials or server-side inference directly.

The following Cloudflare Workers AI setup is optional and requires your own Cloudflare account. It can incur usage costs. No active hosted model or access token is supplied in this archive. Read [Workers AI bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/) and [rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) for provider setup.

- Create a Worker and use brain-worker.js as its source (ES module).
- Bind Workers AI as AI.
- Create a rate-limit binding named BW_LIMIT: e.g. 20 requests per 60 seconds for a single shared key. The binding is a guard, not a hard global spend cap; configure account-level limits/monitoring too.
- Set variable ALLOWED_ORIGIN to the exact origin of your published site, e.g. https://YOUR-USERNAME.github.io (no slash and no repository path).
- Create a long random BW_ACCESS_TOKEN as a server-side secret. Do not commit this token or any private API key to GitHub.
- Deploy the Worker. In BATTLEWORLD's Decision engine panel, enter the Worker HTTPS URL and this access token. The token is held in memory for the current page session. The next exchange verifies the connection. The public static site is accessible to anyone, but only viewers with a valid token can consume your model quota.
- The default model is @cf/meta/llama-3.1-8b-instruct; set AI_MODEL (Worker variable) to another model supporting the same JSON response format if desired.

Worker request format:

    {purpose: "conversation" | "action" | "invitation", agent: {id, name, personality},
     observation: {...}, allowedActions: [...]}

Response format:

    {"type":"repair","target":"workshop","speech":"I'll check the relay.",
     "stance":"offer","to":"akshay","topic":"","invitees":[],
     "response":"none","reason":""}

For a meeting proposal use type call_meeting, target as a public room id, topic, invitees as other resident ids, and speech as the invitation reason. For an invitation reply use type wait and response accept, decline or defer with reason. For conversations, stance listen or close can be used. The Worker supplies trusted character descriptions and asks the model for one schema-constrained decision. The browser validates and applies it, never arbitrary code. Inference requests are paced and limited to one pending request at a time; each resident waits for its own model decision opportunity when due. Routine decisions use local personality rules between model opportunities or when a request cannot be scheduled in time. Invitation requests can fall back to local decisions at the invitation deadline. Failure or timeout explicitly returns to browser rules. The transcript labels cloud and rules speakers distinctly. Model output is not proof of awareness or consciousness.

## Upgrade safely

- Add a personality by copying an agent module, registering it in PEOPLE and the map/stat definitions; extend the meeting seat layout if adding more than five.
- Add an environmental event in EVENTS and classify(), define its state changes and add agent responses.
- Add an action to ACTIONS, duration, validation, room mapping, and World.finish. Adapt the cloud worker schema.
- Modify sprites per agent or shared drawSprite. Keep animation separate from decision state.
- Add a model provider implementing decide(profile, observation), invite(profile, observation), and converse(profile, observation). Keep credentials on the backend.
- If modifying save structure, bump VERSION or implement an explicit migration.

## Known limits

This is a browser-hosted simulation, not an always-on multiplayer server. The default decision mode is procedural, not a true generative LLM. To get model-generated choices and dialogue, configure the optional hosted Worker. The speaking scheduler allows one formal meeting at a time, and rules-mode dialogue uses authored, context-sensitive language. Closing the browser pauses the world. Each browser has its own world and save. Sprites are original procedural pixel art and may overlap on walking tiles. Custom events have physical effects only when recognized by existing rules. The optional cloud adapter requires deployment and real provider testing with your account. The project does not claim human consciousness, actual bodily health or a self-running online service.

## Validation

The v4 engine passed 34 automated checks, including independent start, all five profiles capable of initiating a meeting, separate invitation acceptance and refusal, multiple hosts and venues over a 2,800-tick run, legal movement, one visible bubble, reading tempo at 4× movement, persistence, world effects, and mock hosted meeting/acceptance requests. An additional asynchronous protocol test confirmed all five profiles received mock model decision opportunities, with model-generated meeting proposals, invitation choices and conversation turns. A DOM/Canvas mock checked page startup and controls. Live hosted model deployment and full live browser testing still require your own account and environment.
