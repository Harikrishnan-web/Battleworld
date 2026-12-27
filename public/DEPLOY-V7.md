# BATTLEWORLD V7 — Cloud runner and secure data reset

This is a replacement for the V6 cloud edition (or V5.2 Hosting edition), keeping the castle, six characters, saved Firestore data format and event-based video export. It adds an independently scheduled backend. It is not a live deployment: you must configure and deploy the backend first. The actual Firebase project and Gemini provider have not been used in the offline tests.

## What changed

- V7 adds an administrator-only **Delete all simulation data** button inside God Control. It requires App Check, the exact authenticated administrator UID, a sign-in within the last 15 minutes, and the typed phrase DELETE ALL SIMULATIONS. The server stops active simulations, fences off in-progress runner commits, recursively removes the `simulations` collection (all nested state and event archives), and unlocks new simulation creation after successful deletion. The rest of Firebase remains intact. No arbitrary database path is accepted.
- V7 expands the model's action/target guidance and JSON response token allowance, retains validated correction/retry and skip handling, and uses the same correction path for Test AI Connection. This addresses the old immediate pause on a malformed action, but cannot guarantee every model response is valid.

- Private server-side Gemini requests (Gemini Developer API via its HTTPS API, not the browser Firebase AI Logic SDK). Each resident still receives a separate personality and observation.
- Purpose-specific JSON schema with an exact allowed-action enum, normalized validation, one correction attempt, no invented fallback actions, and safe skip/continue when the correction is invalid. Five consecutive invalid decisions pause with a specific diagnostic. Authentication, provider errors and quota exhaustion also pause safely.
- Administrator-only Test AI Connection button checks App Check and executes a server-side model probe without advancing the kingdom. One probe per minute, counted in the project AI budget.
- Public read-only viewer; privileged controls appear only after administrator sign-in. Firestore rules deny all browser mutations; callable Functions check exact administrator UID and require App Check. Only the backend writes.
- One scheduled function runs every minute. A bounded and leased batch advances each active kingdom and saves its snapshots and events. Closing, switching or signing out of any browser does not stop a cloud kingdom. No extra Cloud Tasks service is needed for this simpler runner. Public views update on committed snapshots (typically about once per minute), not continuously every animation frame. Model latency and service delays can slow simulated time; a budget or error may pause it. Stopped or ended kingdoms no longer request decisions.
- Up to 2 active kingdoms. Server caps: 150 model calls per simulated day per kingdom, 300 actual Gemini call attempts per project per UTC day (including correction and diagnostic calls). These are safety limits, not a guarantee of zero expenditure. Setting a 24-hour simulated day makes long runs more practical than an accelerated 10-minute day. For long archives, use video reconstruction or JSON download as before. Exports use all committed events through a selected cutoff and do not pause cloud kingdoms.

## Before uploading

If upgrading from V6, keep your current public Firebase configuration, rules UID and server secret. There is no need to replace your existing Gemini secret or change AI Logic registration. If upgrading directly from V5.2, follow the full setup below. Pause all active kingdoms before upgrading; wait for active batches to finish.

1. Pause your existing V5.2 kingdom and let it save. If a previous browser's lease remains, close that runner and wait at least 90 seconds. Keep a backup of the existing GitHub commit.
2. Download/extract this upgrade. In `public/firebase.js`, copy the six existing public identifiers from your old file into the new CONFIG (web API key, authDomain, projectId, appId, reCAPTCHA site key, administrator UID). Keep `functionsRegion: 'us-central1'`. Copy only the values, not the old adapter or extra `initializeApp` line. Do not put a Gemini key into this file.
3. In `firestore.rules`, replace `REPLACE_WITH_ADMIN_UID` with the SAME Firebase Authentication user UID. Existing Firebase Auth account, app ID, registered Fraud Defense site key, existing Firestore database, and existing Hosting domains stay unchanged.
4. Replace the `public/`, `firebase.json`, and `firestore.rules` in the existing GitHub repo, add `functions/` with its four source files (`index.js`, `decision.js`, `sync.mjs`, `package.json`), and optionally keep this guide. Keep your public-facing README or update it after successful deployment. The `functions/shared/` directory is generated automatically out of the same public engine and agent files by `sync.mjs` (before Functions deployment), so there is no duplicated source to maintain or upload. Do not upload local `.env` files, service account credentials, node_modules, private API keys or deployment logs.

## Enable Blaze only after you are ready

Cloud Functions require a Blaze billing account. Linking billing can cause chargeable usage, including Gemini Developer API requests, functions, Scheduler, Secret Manager and Firestore. Set billing alerts and review provider quotas; alerts alone do not cap charges. Do not enable this architecture if you must never link a payment method.

For project `battleworld-d6ea4`:
- https://console.firebase.google.com/project/battleworld-d6ea4/usage
- https://console.cloud.google.com/billing/budgets

## Configure a new private server-side Gemini API key

Create a dedicated key for your existing Battleworld Google Cloud project in Google AI Studio: https://aistudio.google.com/apikey . Keep this key private. In the Google Cloud credentials screen select **that new server key** and restrict its allowed API to **Generative Language API**. Do not apply browser referrer restrictions to the server key; the private function reaches the API from Google Cloud, not a browser. Keep the existing Firebase browser API key separate, limited to Firebase services; do not add Generative Language API to it.

Open https://shell.cloud.google.com/ and run:

```sh
cd ~/Battleworld
git pull
cd functions
npm install
cd ..
node functions/sync.mjs
firebase functions:secrets:set BATTLEWORLD_GEMINI_API_KEY --project battleworld-d6ea4
```

If the server secret was already set for V6, skip the final secret command; otherwise, at the secret command's interactive prompt, paste the **new private server key**. Never include the literal key in a shell command, commit, chat, client-side code or deployment screenshot. IF the CLI instead asks for login/authorization, review the prompt and use your own authorized Google account. Do not run firebase init or change your project ID.

## Deploy

First deploy the backend:

```sh
firebase deploy --only functions --project battleworld-d6ea4
```

When the parameter prompt appears, enter the same administrator UID for `BATTLEWORLD_ADMIN_UID`; accept the default `BATTLEWORLD_GEMINI_MODEL` (`gemini-3.5-flash-lite`) only if this model is available to the Gemini Developer API project. Keep region `us-central1` (already configured in the files). Review the CLI's API-enable/permission prompts. Firebase creates the scheduled job when the scheduled function is deployed. If the secret access grant cannot be added automatically, review the indicated runtime service account's minimum Secret Manager access and do not grant project-wide Owner. If the function runtime cannot access Firestore, check its service account's Cloud Datastore User permission. Do not download a service account key. After deployment, the CLI may create local parameter files under `functions/`; do not commit those or any secrets.

Then deploy the frontend and the NEW rules together. These rules block browser writes by design:

```sh
firebase deploy --only firestore:rules,hosting --project battleworld-d6ea4
```

## Test the actual deployed services

1. Open https://battleworld-d6ea4.web.app and hard refresh. Confirm a signed-out viewer can open a kingdom without an authentication prompt. The top bar's Admin sign in remains available only for admins who need controls. If Firestore App Check is enforced, a valid attestation is still required, even for public visitors (no account required).
2. Sign in using the existing administrator email/password. Open God Control and click **Test AI Connection**. On success it shows a valid model action. On failure, code/message distinguishes App Check, server API credentials, quotas, model availability, or invalid output. Check the specific cause rather than relaxing Firestore or App Check. Direct browser Firebase AI Logic is no longer used for the live runner, so its old denial cannot be silently substituted with a rules demo. Its enforcement can remain enabled.
3. Pick existing or create new kingdom with Cloud Gemini, 1 simulated day, 10 minutes per day and an AI call budget of 30. Click Resume. Wait up to 1–2 minutes for the scheduled batch. Confirm the call count, world time, chronicle and residents change. Close every browser tab for several minutes and then reopen the site. Verify progress continued without a browser running. Test God events and Pause. A pause can let an in-flight batch finish saving but must not start another. For new/legacy worlds, root runner status is paused until Resume is pressed.
4. Test two distinct kingdoms, public access signed out, signed-out write denial, video/JSON download, AI failure handling and quota cap. Do not share publicly until successful.
5. View scheduled job and function metrics in Firebase Functions and Google Cloud Scheduler, and monitor Firestore / Gemini usage. The UI reports the latest committed state. A slow model, timed-out function, scheduler delay or quota may slow/stop progress; no architecture guarantees continuous service indefinitely. When a provider or safety limit pauses a world, resolve the error and resume manually.

## Use the reset button

1. Download any video or JSON archives you want to keep. Exported local files are not deleted.
2. Sign in to God Control. If you last signed in more than 15 minutes ago, sign out and sign in again.
3. Scroll to Delete simulation data, type `DELETE ALL SIMULATIONS` exactly, and click the red button. Wait for confirmation.
4. Only after confirmation, choose Create another simulation to start a new kingdom. There is no automatic recreation or rollback. All old simulations are permanently removed, including saved memories, timelines and event frames. The Firebase project, Authentication account, credentials, App Check, Hosting, Firestore rules, unrelated collections and safety-quota/diagnostic metadata are retained.
5. If the reset fails, retry. The server deliberately blocks creation/resume during incomplete deletion. If the request times out or another reset is active, wait at least 10 minutes before retrying (sign in again if needed). For very large archives you may need multiple attempts. Deletion is not atomic; reads and deletes can incur Firestore charges. Back up all data you need before proceeding.

## Test status

JavaScript syntax checked. Offline mocked tests covered administrator reset authorization and confirmation, recent sign-in, recursive deletion scope, deletion failure and retry, preventing in-flight runners from resurrecting deleted data, preserving quota counters, fresh creation after a reset, and allowed-action schemas, invalid responses and bounded retries, provider 403/429 errors, World restore/advance, skipped invalid actions, exact administrator authorization, scheduled runner progress, God events, pause and two-running-world limit. No production backend, real App Check token, Firestore rules emulator, deployed scheduler, actual Gemini response, or browser video encoding was verified. The first deployment/test is necessary.
