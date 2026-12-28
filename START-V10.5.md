# BATTLEWORLD V10.5 — Lost Kingdom: spectator playback and reliability
## Deploy once, run the story to its ending

This version contains the complete static application, the admin-only Firebase rules, and your Firebase web configuration template. It runs on the existing Firebase Spark project using Firebase Hosting, Authentication, Firestore, App Check, and the Gemini Developer API through Firebase AI Logic. No npm install, Cloud Functions, Supabase, external runner, or Blaze plan is required by this architecture.

### 1. Configure and upload

- Pause the old running kingdom once if possible. Close other old Battleworld admin tabs.
- Extract the ZIP. Your repository has a nested Firebase project root at the top-level **public/** folder. Upload the ZIP contents there (not the ZIP itself and not another nested version folder).
- **Keep the existing working nested `public/public/firebase.js`** if it already contains the correct configuration. If you replace it with the new included template, first copy your existing Firebase web `apiKey` and reCAPTCHA Enterprise `recaptchaSiteKey` into the two empty strings. The other project identifiers and administrator UID are already filled using the values you supplied. Retain your working model/replayProtection choices if different. The empty values are intentional; do not deploy the template unfilled. Do not use a Gemini developer secret key, a reCAPTCHA secret key, password, or service-account private key here.
- Upload the included `firestore.rules` and `firebase.json` at the nested project root. The rules match the supplied administrator UID and the new Lost Kingdom mode. Anonymous viewers can read public snapshots; private state and events are administrator-only.
- Keep the Firebase Authentication account, App Check registration, attestation and authorized domains you already configured. Confirm the site key matches the reCAPTCHA Enterprise attestation provider. Do not disable enforcement to make a request succeed.

Useful links:
- Authentication: https://console.firebase.google.com/project/battleworld-d6ea4/authentication/users
- Rules: https://console.firebase.google.com/project/battleworld-d6ea4/firestore/rules
- App Check: https://console.firebase.google.com/project/battleworld-d6ea4/appcheck
- Project settings: https://console.firebase.google.com/project/battleworld-d6ea4/settings/general
- AI Logic model documentation: https://firebase.google.com/docs/ai-logic/models?api=dev

### 2. Deploy rules and Hosting

In your already-cloned Cloud Shell repository:

```bash
cd ~/Battleworld &&
git pull --ff-only &&
cd public &&
node check.mjs &&
firebase deploy --only firestore:rules,hosting --project battleworld-d6ea4
```

The preflight check validates the project root, required files, nonempty public configuration fields, matching administrator UID, current rules and version. It never prints your keys and never contacts Firebase. Fix any missing-value message before deploying.

Open https://battleworld-d6ea4.web.app and hard-refresh (Ctrl+Shift+R). The footer should say **Spark edition · v10.5**. Sign in with your existing Firebase administrator account. For the complete new story, create a fresh kingdom (old saved kingdoms are not deleted). Select any active duration from 10 minutes to 365 days, choose Firebase AI Logic, leave the AI application cap Unlimited, and press Run once.

### 3. Full-stretch story

The story director and rules run locally in the authenticated administrator browser. Gemini enriches ordinary conversations and personal work/relationship choices when available. Story scenes and local dialogue deliberately do not require Gemini; their source is marked **Story** or **Rules**, and actual model speech is marked **Gemini**. This is not a pretense that scripted or procedural speech is AI-generated. Each resident's actual state, prior work, trust and a saved individual preference affect the choice and outcome. The same husband and survivor are not predetermined.

| Era | Required story milestone |
| --- | --- |
| Start | The five brothers gather and each speaks |
| 12% | Nyra arrives, speaks and meets the brothers |
| 27% | Every surviving brother confesses his love to her |
| 40% | Nyra selects one confessing brother; he becomes king |
| 50% | The rejected brothers object to the marriage law |
| 56%, 66%, 76%, 86% | Remaining brothers confront each other in non-graphic fictional duels, with losing residents perishing |
| 94% | The surviving king and Nyra reflect on the outcome |
| 100% | Final king or kingdom collapse is recorded |

Milestone percentages trigger gatherings, not instantaneous teleportation. Characters walk into the room, deliver one line at a time with a listening gap, and the relevant decision takes effect during the scene. A kingdom can fall earlier through survival failure. If unresolved contestants remain at the deadline, the last succession conflict is resolved so there cannot be multiple final kings. Each character can work, sleep, eat and take over a deceased resident's responsibilities. The life bar reflects actual state. Public viewers get saved snapshots, a freshness indicator and a bounded, ordered playback of actual recorded speech with no repeats across snapshot updates. This is playback of committed history, not instantaneous live movement: only the admin runner has the continuous local state. A spectator can see the latest transcript even when the playback queue skips older lines to catch up. Visitors are not required to sign in. The follow-speaker camera, milestone timeline and non-graphic animated clashes are available in the world view. Highlights include important saved scenes and the ending, encoded on demand by the administrator's browser.

### 4. Automatic recovery and free-plan boundaries

- A stalled or denied AI request does not stop the story, local conversation, movement, or clock. The independent scene and individual AI lanes use automatic bounded backoff, SDK-managed credential refresh, and compatible JSON fallback. Even the AI SDK initializes independently from the Firestore connection. No manual Retry AI setup button is needed.
- Unlimited means no Battleworld application-level cap by default. Google provider quotas and Firestore free-plan allowances still apply. Set Unlimited AI calls in God Control for old kingdoms with stored optional caps.
- A genuine Firestore connection failure temporarily pauses save-dependent progress, automatically attempts to reconnect, and protects the saved checkpoint. Firebase security denials are not bypassed. Permanent configuration failures cannot be repaired merely by retrying; the local story can handle AI-only failures, but cannot synchronize without authorized Firestore access.
- Keep one authenticated administrator browser open and awake. Spark Hosting does not supply a background compute runner. Closing all admin browsers or suspending the device stops active progress until an authenticated administrator returns. Other browsers see the shared saved state; only one runner holds the lease. A deliberate Pause stays paused. Users should monitor free-plan quotas for long simulations.
- Delete simulation data remains a deliberate, confirmed admin action. Never reset your data merely to resolve an AI error.
- The video exporter generates highlights on demand without storing video blobs in Firestore. Actual browser codec support varies. New event frames retain the render state rather than duplicating private plans or redundant public data; older event frames remain compatible. A large unsaved event backlog uses fenced bounded transactions, publishing the latest snapshot only when all events through its cutoff have been stored. For long simulations, ordinary checkpoints and nonurgent AI planning have more natural spacing to reduce write/request pressure, with key events saved more promptly. Unlimited removes application caps, not provider or free-plan quotas.

### 5. Minimal code layout

- `public/agents/`: six individual personalities, sprite definitions and animation settings.
- `public/environment.js`: world movement, validation, work, survival and scene execution.
- `public/plot.js`: timed story director, confession choice, rivalry resolution, rule-based dialogue.
- `public/decision.js`: Gemini prompts, response validation and recovery.
- `public/story.js`: life, chapter and key-event selection.
- `public/god.js`: UI and admin simulation controls.
- `public/client.js`: Firebase connection, authentication, lease, persistence, archives and lazy AI.
- `public/firebase.js`: one public Firebase configuration file. Only browser public identifiers, never private credentials.
- `public/chronicle.js`: JSON archive and key-event video rendering.
- `public/playback.js`: bounded, read-only recorded dialogue playback for spectators.
- `public/boot.js`, `index.html`, `style.css`: entry point and frontend.
- `firebase.json`, `firestore.rules`: Hosting configuration and administrator-only write access rules.
- `check.mjs`: offline deployment preflight.
- `tests/smoke.mjs`: local regression suite; run with `node tests/smoke.mjs`. No npm installation, live API requests or actual database writes.

### Tested locally

The included smoke suite exercises complete ten-minute runs with AI denied and with mocked AI available, all six speaking, five confessions, one marriage, four duel deaths, a final king, no overlap, checkpoint restoration during both a confession and a clash, archive verification and key highlights, compact frames, spectator deduplication and queue limits, flexible duration, Unlimited values, collapse, and a 421-event backlog saved through bounded transactions without exposing an incomplete public cutoff. Preflight passed with mock nonempty values and correctly rejected the blank template and a mismatched administrator UID. JavaScript syntax and UI element references were validated. Actual Firebase/Auth/App Check/Gemini production access, real browser rendering and video encoding have not been verified against your account. The live site and database were not changed.
