# BATTLEWORLD V8 — Spark + external scheduled runner

**Keep Firebase on Spark.** Firebase Hosting, Firestore, Firebase Auth and Firebase App Check stay in your existing project. The background engine uses a separate **Supabase Free** project (Edge Functions + Cron). This is required because Firebase Spark cannot deploy Cloud Functions or Cloud Scheduler. The runner calls the Gemini Developer API using its own private key, not browser Firebase AI Logic. Firebase AI Logic may stay configured, but is not used for server decisions. No Firebase project, database, app, login account, reCAPTCHA key or API browser configuration is recreated.

Free services have quotas and may suspend, pause, delay or fail. Supabase free projects can be paused after inactivity; check its dashboard. The schedule runs approximately once per minute, not continuously every animation frame. Real Gemini latency and quotas may slow or pause simulation time. Up to one kingdom runs at a time; unlimited creation is subject to Firestore limits. The project counts at most 60 Gemini request attempts per UTC day, including tests/retries. Gemini's own free quota may be lower. For extended eras use the 24-hour simulated day setting and establish an achievable AI-call budget. Do not link a billing account or enable paid plans if you want to remain at no charge. No guaranteed year-long uptime is implied.

## 1. Update your existing GitHub repository (do not clone again)

Your screenshot showed that the actual V7 project root is the **public folder** of your GitHub repo. The existing browser config is therefore `public/public/firebase.js` and the existing rules file is `public/firestore.rules`, relative to GitHub's root. Keep both files. They are intentionally ABSENT from this ZIP.

Open https://github.com/Harikrishnan-web/Battleworld, enter its existing top-level `public/` folder, and upload the **contents** of this extracted ZIP there. Do not upload the ZIP itself, don't create an extra V8 folder, and don't delete the existing Firebase config or rules. In this nested project layout, the new `public/runner.js` in the ZIP goes to `public/public/runner.js` in GitHub. The new `firebase.json` replaces the nested `public/firebase.json`; it contains Hosting only. The old V7 `public/functions/` directory is obsolete, and is never deployed or hosted by the new configuration. You may keep it temporarily or delete it after verifying V8. Do not deploy from the outer project root (its old Hosting configuration can publish unintended files).

The existing browser config must export `CONFIG` with firebaseConfig, recaptchaSiteKey and adminUid, as in V5/V6/V7. V8 reads those existing values and will not modify them. The deployed Firestore rules must already permit public simulation reads (bounded lists) and restrict private state, archives and any permitted browser writes to the exact authenticated admin UID. V7's deny-browser-writes rules are preferable, but the prior V5.2 admin-only rules are compatible with the runner. If existing deployed rules are insecure or block required reads, that is a configuration issue that cannot safely be fixed without changing rules. This ZIP neither supplies nor deploys rules. Do not use test-mode rules.

## 2. Create Supabase Free project (one-time)

Open https://supabase.com/dashboard and create a **Free** project called Battleworld. Do not select a paid plan. Set your own private database password; never put it into GitHub. Copy the project reference from the project's dashboard or URL. The public runner endpoint will be:

    https://YOUR_PROJECT_REF.supabase.co/functions/v1/battleworld

In GitHub, edit only the new nested `public/public/runner.js`, setting RUNNER_URL to that complete URL. Save the commit. This URL is public and is not a secret. You will not have to edit firebase.js.

## 3. Create a dedicated least-privilege Firestore service identity (one-time)

In Google Cloud Console select the EXISTING project `battleworld-d6ea4`:
https://console.cloud.google.com/iam-admin/serviceaccounts?project=battleworld-d6ea4

Create a dedicated service account named `battleworld-runner`. Grant it **Cloud Datastore User** (roles/datastore.user), not Owner, Editor, or Firebase Admin. Create one JSON key for this service account. This credential grants broad read/write access to project Firestore outside Firebase rules; treat it as highly sensitive. Store it only in Supabase secrets; never in GitHub, Hosting, code, chat, screenshots or a browser. Delete local temporary copies after safe transfer; revoke the key in Google Cloud if exposed. If your project organization prohibits service account keys, STOP and use an authorized alternative identity setup; do not weaken organization policy.

## 4. Set the runner secrets (one-time)

Create a dedicated Gemini Developer API key for the existing Spark project at https://aistudio.google.com/apikey. Restrict this **new private server key** to Generative Language API in the Google Cloud Credentials screen. Do not add Generative Language API to your public Firebase browser key. Do not reuse any public browser key as the Gemini key. The model default is `gemini-3.5-flash-lite`; use a supported free-tier Gemini model in that project.

In your Supabase project, open Edge Functions > Secrets (or the project's secrets settings) and add:

| Name | Value |
|---|---|
| FIREBASE_PROJECT_ID | battleworld-d6ea4 |
| FIREBASE_PROJECT_NUMBER | 181258761710 |
| FIREBASE_APP_ID | 1:181258761710:web:a1f7e23cfb3ba3d72e4aff |
| FIREBASE_ADMIN_UID | Your existing Firebase Auth administrator UID |
| FIREBASE_SERVICE_ACCOUNT | Entire dedicated service-account JSON document |
| GEMINI_API_KEY | New private Gemini Developer API key |
| GEMINI_MODEL | gemini-3.5-flash-lite (or eligible available model) |
| CRON_SECRET | Random private 64-character hexadecimal string generated using openssl rand -hex 32 |

Do not send any values of the private secrets to ChatGPT or post logs/screenshots containing them. Do not commit local env files. The app verifies both Firebase Auth ID tokens and App Check JWTs using Google's rotating public signing keys, checks the exact configured administrator and app IDs, accepts only the two Firebase Hosting origins, and validates every action. The cron token can only invoke the scheduled runner, never admin operations. It should be rotated if exposed. A Firebase ID token is accepted until expiry (normally short-lived); App Check is not replay protection for captured tokens, and browser sign-out alone does not revoke a previously issued token.

## 5. Deploy the external runner

Use your existing Cloud Shell repo, which has the nested project root shown in your screenshot. Paste:

```bash
cd ~/Battleworld &&
git pull --ff-only &&
cd public &&
node sync-runner.mjs &&
npx --yes supabase login
```

Follow CLI login safely in your browser. Supply your Supabase account authorization, not Firebase credentials. Replace YOUR_PROJECT_REF in the next command with your actual project reference.

```bash
cd ~/Battleworld/public &&
npx --yes supabase functions deploy battleworld --project-ref YOUR_PROJECT_REF --no-verify-jwt
```

The `--no-verify-jwt` flag disables Supabase-specific JWT validation only because this app uses **Firebase** identity. The function itself verifies real Firebase Auth and App Check and rejects unauthenticated requests. Do not remove its verification code. The function must be reachable (the browser and cron call it), but access is not public.

## 6. Schedule the background simulation

In the same Supabase project, enable Cron (pg_cron) and pg_net if not already enabled, using the SQL Editor:

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;
```

In the Supabase Vault dashboard, create one secret named **battleworld_cron_secret**, with the exact same private value as Edge Function secret CRON_SECRET. Keep it in Vault and never hardcode it into a public SQL or repo file.

Run this SQL in the private Supabase SQL Editor, replacing YOUR_PROJECT_REF with the actual project reference:

```sql
select cron.schedule(
  'battleworld-runner',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/battleworld',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-battleworld-cron',
      (select decrypted_secret from vault.decrypted_secrets
       where name = 'battleworld_cron_secret' limit 1)
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
```

Keep the job only once; use the Cron dashboard to confirm the schedule and inspect function logs. Never publish the Vault secret. To stop the runner indefinitely, pause/remove the named Cron job in the dashboard (the normal site Pause button only pauses the selected kingdom). Set a conservative provider rate limit and monitor Firebase, Supabase and Gemini free-tier usage separately.

## 7. Deploy Firebase Hosting ONLY

After the function is deployed and RUNNER_URL was committed, paste:

```bash
cd ~/Battleworld &&
git pull --ff-only &&
cd public &&
test -f public/firebase.js &&
test -f public/runner.js &&
firebase deploy --only hosting --project battleworld-d6ea4
```

**No Cloud Functions command. No Blaze. No Firestore rules deployment.** Hosting points only to the inner public folder. Never run the outer Firebase configuration. Do not overwrite the original Firebase config. Open https://battleworld-d6ea4.web.app and hard refresh (Ctrl+Shift+R).

## 8. Verify before sharing

- Public visitors can view simulations without authentication. Firebase App Check may still require an attestation.
- Sign in using your existing Firebase admin account. Test AI Connection must return a valid action; if it fails inspect the exact error and private Edge Function logs. A provider 403 can mean key/API permissions; 429 can mean quota; 404 can mean model unavailable. Do not disable App Check.
- Create one new Cloud Gemini kingdom and Resume. Wait 2–3 minutes for snapshots and conversations. Close all browser tabs, wait several minutes, then reopen on any device and verify the committed simulation progressed. Only one active kingdom is permitted on V8 Free; other kingdoms are saved independently.
- Reset: download archives first. Sign in within the last 15 minutes; type DELETE ALL SIMULATIONS inside God Control. The server fences old worker commits and stops active kingdoms, then the scheduled runner deletes the app's simulation roots, known state documents and event archives in bounded batches (including orphaned documents). Check reset status, or return later. No new kingdom is allowed during reset. Large archives take time, and unexpected subcollections or Firestore quota exhaustion may require manual attention. Unrelated data, quota counters, Auth accounts, credentials and project settings are preserved. Deletion is permanent.
- Video/JSON downloads are reconstructed from saved events on demand, not stored as video files.
- The browser client does not call Gemini directly or write Firestore; the external authorized runner does. Existing rules may still allow the exact admin to write; other visitors must not be allowed to write.

## Test status and limits

JavaScript syntax checked, offline mock tests passed: admin authorization and confirmation, scheduler advance, single active kingdom, model correction retry, diagnostic, reset during an in-flight decision, asynchronous deletion, failure recovery, orphaned events, preserving usage counters, creation after reset. Actual Supabase deployment, JWT/App Check verification against live tokens, Firestore REST transaction behavior against live Firebase, scheduler execution and Gemini quota/model availability have NOT been tested on your account. No live data was changed. This is a working-design source package requiring the one-time deployment/test above, not a deployed guarantee. Provider limits or outages can interrupt any free service. No reduced-security fallback or fake AI decisions are made.
