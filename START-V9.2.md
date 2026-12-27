# BATTLEWORLD V9.2 — Firebase Spark, continuous castle

**No Supabase, no Cloud Functions, no Cloud Scheduler, no Blaze, no external runner URL, no npm installation.** V9.2 uses Firebase Hosting, Firebase Authentication, Firestore, App Check and Firebase AI Logic (Gemini Developer API) in the administrator browser. Anyone can view saved kingdoms on supported modern browsers, including phones. One active kingdom runs at a time; other saved kingdoms remain independent.

## 1. Upload correctly (use your existing repository)

Your previous GitHub tree showed the actual project root nested inside the repository's top-level `public` folder. Its website files are at `public/public/`, relative to the GitHub root.

1. Pause any running older simulation and close old Battleworld administrator tabs.
2. Extract this ZIP. Open https://github.com/Harikrishnan-web/Battleworld, enter the **existing top-level public folder**, and upload the ZIP's **contents**, not another V9 folder.
3. Keep your existing `public/public/firebase.js` and `public/firestore.rules` in the GitHub repository. Neither file is included in this ZIP and neither should be overwritten.
4. The new `public/client.js`, `public/decision.js`, `public/boot.js`, `public/god.js`, `public/environment.js` and other frontend files go into the nested website directory. The new hosting-only `firebase.json` goes into the nested project root.
5. Old V8 `supabase/`, `sync-runner.mjs`, and `public/runner.js`, and old V7 `functions/` can be removed from the nested project root. They are not imported or deployed by V9.2. Do not remove your configured firebase.js. Do not deploy using the outer GitHub root's Firebase configuration.

Your existing firebase.js must export a CONFIG object containing firebaseConfig (apiKey, authDomain, projectId, appId), recaptchaSiteKey, and adminUid, as in V5 through V8. It may optionally contain model and replayProtection settings. V9.2 imports those identifiers, defaults to the eligible `gemini-3.5-flash-lite` model if no model is specified, and defaults to limited-use App Check tokens. The Gemini provider key is managed by Firebase AI Logic; it is never placed in the website.

## 2. Deploy Hosting ONLY

Use your already cloned Cloud Shell repository. Paste exactly:

```bash
cd ~/Battleworld &&
git pull --ff-only &&
cd public &&
test -f public/firebase.js &&
test -f public/boot.js &&
test -f public/client.js &&
firebase deploy --only hosting --project battleworld-d6ea4
```

This command stops if the required files are missing. No other deployment or billing upgrade is needed. Visit https://battleworld-d6ea4.web.app and hard refresh (Ctrl+Shift+R). The footer should show **Spark edition · v9.2**. If a module cannot load, the startup screen reports an error instead of indefinitely displaying Connecting.

## 3. Firebase requirements (existing settings)

Keep your existing Firebase Spark project, registered web app, administrator user, App Check site key, authorized domains, and browser API restrictions. Firebase AI Logic must already be initialized with the **Gemini Developer API**, an eligible model and available free-tier quota. Enforce App Check for the AI Logic and Firestore resources where your configuration supports it, and retain provider rate limits. Do not place a private Gemini key in firebase.js. Do not enable the Generative Language API on the public browser key.

V9.2 requires the prior Spark/Hosting edition's **exact administrator UID write permissions** for simulation root docs, `state/private`, and events, with anonymous public read of root snapshots and admin-only archive/private reads. A private control record is stored at `simulations/battleworld-internal-control-v9/state/private` without a root document, so public collection lists cannot reveal its contents. Existing V5.2 rules support this schema. If you previously deployed V7's blanket deny-client-write rules, they will prevent V9.2 from saving (including the control record). In that case you must restore the earlier admin-only Spark rules once; do not make the database public-writable or disable App Check. This ZIP deliberately does not include or deploy rules or Firebase config. A rules denial is a configuration issue, not a transient retry issue.

This is a client-executed architecture. The Firebase Authentication UID and Firestore security rules enforce database authorization. The client guard is not an authoritative server-side AI authorization or hard quota boundary; a modified browser could attempt AI Logic requests, so use App Check enforcement and provider-side rate limits. There is no private Gemini key exposed in the application, but App Check is not an absolute guarantee that a public web app cannot be abused. Keep the admin account secure.

## 4. Start once, recover automatically

Sign in to God Control, select or create a kingdom with Firebase AI Logic, click **Run** once, and keep that authenticated administrator browser open. The runner lease and active intent are persisted transactionally. An administrator tab that reopens/signs in can automatically take over after the previous two-minute lease expires. Only one tab can own a kingdom; if another administrator is running it, wait or use deliberate Pause. Browsing another kingdom and exporting a video do not stop the active kingdom.

- An invalid model action is constrained using a purpose-specific JSON enum. One corrective attempt is made; if that is also invalid, that turn is skipped without inventing fake AI output. Repeated invalid actions use a cooldown then retry automatically.
- AI requests are asynchronous: a pending Gemini request, invalid response, retry delay, or quota wait no longer stops movement, the simulated clock, speech timing or the previously chosen tasks. Only new model decisions wait. Permanent AI setup errors are shown in God Control; the castle keeps running while you fix them. A Firestore persistence failure or loss of the runner lease still protects saved data by stopping progress until safe to continue.
- Rate-limit errors retry with increasing delays. The project safety budget defaults to 60 counted model attempts per UTC day (including diagnostic and correction requests). In God Control, set **AI calls per real UTC day** to any whole number from 0 to 10,000 and press Update. Zero removes only Battleworld’s own daily cap; the existing 6 attempts per minute safety guard and all actual Firebase/Gemini provider quotas still apply. The usage count is not reset by changing the limit. Reaching the project daily budget automatically waits for the next UTC day or until you raise the cap enough. Provider limits may be lower or use a different reset time.
- The chosen **simulated-day** AI budget is separate and editable from 1 to 10,000 calls: if reached, no new AI decisions occur until the next simulated day. When agents are idle between model decisions, they can perform labeled routine upkeep: eating, sleeping, role-based farming, cooking, repairs, security, music or other ordinary activity. This is local world behavior, not fabricated Gemini output. The AI still exclusively determines new conversations, invitations, relationship actions, claims, elections and other deliberate story decisions. For longer runs use a slower 24-hour simulated day and a realistic budget.
- Firestore transactions save progress about every 30 seconds (more promptly for new archive events). Normal in-flight saves do not freeze movement. Actual persistence failures pause progress and retry with backoff. The world lease and transaction fence prevent an expired runner from writing over a new runner or reset.
- A deliberately pressed Pause saves and clears the persistent run intent, so it does not automatically restart. An ended simulation also stops automatically. Permanent errors (bad credentials, App Check denial, unsupported model, misconfigured rules) need correction, then retry after fixing. The connection test helps diagnose these rather than retrying impossible requests forever.
- A refresh or browser closure cannot be guaranteed to save the very last uncommitted ticks. After re-authentication, the latest committed checkpoint returns automatically when the lease expires. Admin sessions remain in memory, so refresh/closure requires sign-in, not repeated Run. A screen wake lock is requested where supported; it cannot override browser tab suspension, device sleep, or OS shutdown. Spark alone cannot execute when all administrator browsers are closed. Visitors remain read-only; they do not become untrusted compute runners.

## 5. Delete simulation data

Sign in recently (within 15 minutes), download any desired archives, then type DELETE ALL SIMULATIONS in God Control and press the red button. The client first transactionally invalidates active run intent/leases and locks new creation. It deletes the listed saved simulation roots, each known private state document, and their event archives in bounded batches. The reserved control record and AI-usage counters, Auth accounts, Firebase project, unrelated collections, credentials and Hosting remain. Old orphan documents without a simulation root, or manually created subcollections outside the app schema, cannot be discovered by this browser reset; inspect those separately in Firestore console if needed. Root documents are deleted last to avoid leaving new orphan state/event data.

Reset is permanent, not atomic. V9.2 now recovers an abandoned reset lock without deleting additional data. An explicit reset is never triggered automatically by opening the app. Confirmation and recent-login checks are client safeguards; the actual authorization boundary is your exact UID Firestore rules.

## 6. Fix the disabled New / + button after an interrupted reset

The V9 message “Data reset in progress. Finish the reset before running.” indicates a saved reset lock, not necessarily an active deletion job.

1. Deploy V9.2 and sign in as administrator. A previous reset lease might last up to two minutes.
2. If Firestore confirms that no simulation root documents remain, V9.2 automatically clears the expired reset lock. Click **+ New** to create a simulation.
3. If saved kingdoms remain, open God Control and scroll to **Interrupted reset**. Click **Check and unlock if empty** to recheck. If it still reports saved kingdoms, type **STOP RESET** and click **Cancel interrupted reset**. Sign out and back in first if your sign-in is more than 15 minutes old.
4. Cancellation only clears the abandoned lock and invalidates old runners. It preserves the remaining records; it cannot restore records that were already deleted. It will not override a live reset lease. Do not use the red deletion button unless you deliberately want to delete every remaining kingdom.

The control document stays at the existing V9 path, so this update repairs the old lock rather than abandoning it in a new database record. Existing Firebase settings and security rules stay unchanged.

## 7. Test after deployment

Sign in, click Test AI Connection, create a Cloud/Firebase AI Logic kingdom, click Run and verify snapshots for a few minutes. Open another device as a signed-out visitor to confirm synchronized saved snapshots. Test a temporary network disconnect while the admin browser stays open: reconnect and wait for the automatic retry. Test a page refresh: sign in again and wait up to the old lease expiration. Explicitly Pause and reopen to confirm it does not restart. Test reset only with disposable simulations. All public readers and event archives consume Firestore quota; free services can be rate limited or unavailable.

## Offline test status

JavaScript syntax and static UI element references checked. The retained V9.1 mocked Firestore tests passed for expired-empty reset recovery, live reset lease protection, preserving existing records after partial reset, cancellation confirmation and recent-login checks, admin-only operations, fresh creation, daily usage accounting, flexible caps, automatic quota-wait recovery, stale runner fencing, and deliberate Pause. V9.2 local tests passed for a delayed AI promise while other residents move, continuous clock and routines during provider quota and configuration failures, automatic retry, invalid decisions, speech timing, save-in-flight behavior, simulated-day rollover, and restored state. The authenticated deployment, actual provider timing, App Check and production rules have not been verified against your account. The local Chromium binary was unavailable, so full browser rendering could not be tested here. No live Firebase data has been modified.
