# BATTLEWORLD V10 — Firebase Spark, kingdom life and final highlights

**No Supabase, no Cloud Functions, no Cloud Scheduler, no Blaze, no external runner URL, no npm installation.** V10 uses Firebase Hosting, Firebase Authentication, Firestore, App Check and Firebase AI Logic (Gemini Developer API) in the administrator browser. Anyone can view saved kingdoms on supported modern browsers, including phones. One active kingdom runs at a time; other saved kingdoms remain independent.

## 1. Upload correctly (use your existing repository)

Your previous GitHub tree showed the actual project root nested inside the repository's top-level `public` folder. Its website files are at `public/public/`, relative to the GitHub root.

1. Pause any running older simulation and close old Battleworld administrator tabs.
2. Extract this ZIP. Open https://github.com/Harikrishnan-web/Battleworld, enter the **existing top-level public folder**, and upload the ZIP's **contents**, not another V9 folder.
3. Keep your existing `public/public/firebase.js` and `public/firestore.rules` in the GitHub repository. Neither file is included in this ZIP and neither should be overwritten.
4. The new `public/client.js`, `public/decision.js`, `public/boot.js`, `public/god.js`, `public/environment.js` and other frontend files go into the nested website directory. The new hosting-only `firebase.json` goes into the nested project root.
5. Old V8 `supabase/`, `sync-runner.mjs`, and `public/runner.js`, and old V7 `functions/` can be removed from the nested project root. They are not imported or deployed by V10. Do not remove your configured firebase.js. Do not deploy using the outer GitHub root's Firebase configuration.

Your existing firebase.js must export a CONFIG object containing firebaseConfig (apiKey, authDomain, projectId, appId), recaptchaSiteKey, and adminUid, as in V5 through V8. It may optionally contain model and replayProtection settings. V10 imports those identifiers, defaults to the eligible `gemini-3.5-flash-lite` model if no model is specified, and defaults to limited-use App Check tokens. The Gemini provider key is managed by Firebase AI Logic; it is never placed in the website.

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

This command stops if the required files are missing. No other deployment or billing upgrade is needed. Visit https://battleworld-d6ea4.web.app and hard refresh (Ctrl+Shift+R). The footer should show **Spark edition · v10**. If a module cannot load, the startup screen reports an error instead of indefinitely displaying Connecting.

## 3. Firebase requirements (existing settings)

Keep your existing Firebase Spark project, registered web app, administrator user, App Check site key, authorized domains, and browser API restrictions. Firebase AI Logic must already be initialized with the **Gemini Developer API**, an eligible model and available free-tier quota. Enforce App Check for the AI Logic and Firestore resources where your configuration supports it, and retain provider rate limits. Do not place a private Gemini key in firebase.js. Do not enable the Generative Language API on the public browser key.

V10 requires the prior Spark/Hosting edition's **exact administrator UID write permissions** for simulation root docs, `state/private`, and events, with anonymous public read of root snapshots and admin-only archive/private reads. A private control record is stored at `simulations/battleworld-internal-control-v9/state/private` without a root document, so public collection lists cannot reveal its contents. Existing V5.2 rules support this schema. If you previously deployed V7's blanket deny-client-write rules, they will prevent V10 from saving (including the control record). In that case you must restore the earlier admin-only Spark rules once; do not make the database public-writable or disable App Check. This ZIP deliberately does not include or deploy rules or Firebase config. A rules denial is a configuration issue, not a transient retry issue.

This is a client-executed architecture. The Firebase Authentication UID and Firestore security rules enforce database authorization. The client guard is not an authoritative server-side AI authorization or hard quota boundary; a modified browser could attempt AI Logic requests, so use App Check enforcement and provider-side rate limits. There is no private Gemini key exposed in the application, but App Check is not an absolute guarantee that a public web app cannot be abused. Keep the admin account secure.

## 4. Start once, recover automatically

Sign in to God Control, select or create a kingdom with Firebase AI Logic, click **Run** once, and keep that authenticated administrator browser open. The runner lease and active intent are persisted transactionally. An administrator tab that reopens/signs in can automatically take over after the previous two-minute lease expires. Only one tab can own a kingdom; if another administrator is running it, wait or use deliberate Pause. Browsing another kingdom and exporting a video do not stop the active kingdom.

- Gemini uses each resident's individual personality to produce an immediate action, an optional short objective, and up to three structured follow-up tasks. The existing rules engine validates and performs those steps while the model is free to plan for other residents. Plans survive a saved checkpoint and are revalidated against the current world when executed. They are bounded to avoid indefinitely following stale instructions.
- Residents have periodic social planning opportunities. A model may choose to greet a nearby resident, invite someone to a meeting, or wait. If the chosen resident moves out of range during the request, the rules can arrange a meeting instead. An invitation can include a model-authored opening line that is spoken on arrival. Rules never invent speech, acceptance, relationship decisions or replies.
- The next speaker's actual model reply is requested during the preceding line. Once ready it waits for the preceding dialogue and a short listening gap before displaying. Lines are limited to 18 words and normally visible for approximately 2.6–5 seconds, with a 0.6-second gap. Actual model latency can make a gap longer.
- A pending Gemini request, invalid response, retry delay, or provider quota wait does not stop movement, existing model plans, basic routines, the simulated clock or speech timing. A malformed action receives one correction attempt where quota permits; if still invalid, it is skipped. Permanent AI setup errors remain visible for correction. Persistence failure or lease loss can still stop progress to protect saved records.
- The project-wide daily cap and the per-simulation daily cap now both default to **0 (uncapped by Battleworld)** for new/unconfigured values. Existing stored limits are preserved. Open God Control for the selected kingdom and click **Remove app AI caps** to set both to zero. You can optionally set either to a positive whole number up to 10,000. The old fixed six-requests-per-minute application limiter is removed; pending requests remain serialized, and provider quota errors still back off automatically. Actual Firebase/Gemini free quotas and Firestore usage limits cannot be removed. Uncapped usage can exhaust those quotas rapidly.
- Routine upkeep is the fallback only when no model plan or active task is available. It performs basic needs and duties without fabricating model dialogue. Routine tasks can be interrupted by the planner, and an interrupted AI-plan task may be queued for later after a conversation.
- Firestore transactions save progress about every 30 seconds (more promptly for new archive events). Normal in-flight saves do not freeze movement. Actual persistence failures pause progress and retry with backoff. The world lease and transaction fence prevent an expired runner from writing over a new runner or reset.
- A deliberately pressed Pause saves and clears the persistent run intent, so it does not automatically restart. An ended simulation also stops automatically. Permanent errors (bad credentials, App Check denial, unsupported model, misconfigured rules) need correction, then retry after fixing. The connection test helps diagnose these rather than retrying impossible requests forever.
- A refresh or browser closure cannot be guaranteed to save the very last uncommitted ticks. After re-authentication, the latest committed checkpoint returns automatically when the lease expires. Admin sessions remain in memory, so refresh/closure requires sign-in, not repeated Run. A screen wake lock is requested where supported; it cannot override browser tab suspension, device sleep, or OS shutdown. Spark alone cannot execute when all administrator browsers are closed. Visitors remain read-only; they do not become untrusted compute runners.

## Kingdom life and the evolving story

- The Kingdom life meter is distinct from elapsed-era progress. It reflects stability, food and crops, surviving population, resident health, morale and castle infrastructure. Its color and trend show healthy, strained, critical or dying conditions. Sustained severe material failure depletes life; improved conditions allow recovery. At zero life, the kingdom falls and its ending is recorded. An era can also end normally when its chosen duration elapses. No romance, fight, death or ruler change is predetermined.
- The current chapter is derived from actual events and conditions: founding, rebuilding, survival pressure, Nyra's arrival, courtship, partnership, rivalry, succession, brink of collapse, and the ending. The relevant story and risk data are included in the AI's observations.
- A deceased resident's operational duties receive a temporary acting caretaker among the survivors, while the AI may decide to claim a vacant role. The crown is not assigned by this fallback; succession is decided by the election mechanism. The existing AI-planner, rule executor, optional uncapped mode and social scheduler remain.

## Key-event video (not continuous footage)

From any saved kingdom, sign in as administrator and click **Highlights** in the world header or **Download highlights** in its simulation card. When the kingdom ends, **Download final highlights** appears in the ending panel. The final archive includes the ending. A live simulation can also produce a highlight reel through its latest committed checkpoint.

V10 maintains a small, bounded index of significant event metadata as part of the existing private simulation state, with no new collections or rules. The reel selects up to 32 chronological clips: the founding and ending, arrivals, deaths, crown changes, relationships, disputes or reconciliation, major crises, life transitions, representative conversation and important work. It skips ordinary days and AI errors. Selection is automatic and may omit repeated events or dialogue. It renders animated castle snapshots and recorded event text, not a screen recording or invented audio. Each clip lasts around 2.8–6.5 seconds (ending 6 seconds), for a maximum of approximately 3.5 minutes.

New V10 kingdoms normally fetch only the selected event documents, not their entire archive. Older saved kingdoms that lack a complete V10 highlight index remain compatible: their first or subsequent highlight export scans the full older archive to choose the key events. This can use additional Firestore reads for long legacy simulations. The full JSON archive remains a separate administrator download. No video file is stored in Firestore; compatible browsers encode the reel locally as WebM or MP4. Keep the export tab visible until the download finishes. Actual MediaRecorder format support depends on the browser.

## 5. Delete simulation data

Sign in recently (within 15 minutes), download any desired archives, then type DELETE ALL SIMULATIONS in God Control and press the red button. The client first transactionally invalidates active run intent/leases and locks new creation. It deletes the listed saved simulation roots, each known private state document, and their event archives in bounded batches. The reserved control record and AI-usage counters, Auth accounts, Firebase project, unrelated collections, credentials and Hosting remain. Old orphan documents without a simulation root, or manually created subcollections outside the app schema, cannot be discovered by this browser reset; inspect those separately in Firestore console if needed. Root documents are deleted last to avoid leaving new orphan state/event data.

Reset is permanent, not atomic. V10 retains recovery of an abandoned reset lock without deleting additional data. An explicit reset is never triggered automatically by opening the app. Confirmation and recent-login checks are client safeguards; the actual authorization boundary is your exact UID Firestore rules.

## 6. Fix the disabled New / + button after an interrupted reset

The V9 message “Data reset in progress. Finish the reset before running.” indicates a saved reset lock, not necessarily an active deletion job.

1. Deploy V10 and sign in as administrator. A previous reset lease might last up to two minutes.
2. If Firestore confirms that no simulation root documents remain, V10 automatically clears the expired reset lock. Click **+ New** to create a simulation.
3. If saved kingdoms remain, open God Control and scroll to **Interrupted reset**. Click **Check and unlock if empty** to recheck. If it still reports saved kingdoms, type **STOP RESET** and click **Cancel interrupted reset**. Sign out and back in first if your sign-in is more than 15 minutes old.
4. Cancellation only clears the abandoned lock and invalidates old runners. It preserves the remaining records; it cannot restore records that were already deleted. It will not override a live reset lease. Do not use the red deletion button unless you deliberately want to delete every remaining kingdom.

The control document stays at the existing V9 path, so this update repairs the old lock rather than abandoning it in a new database record. Existing Firebase settings and security rules stay unchanged.

## 7. Test after deployment

Sign in, click Test AI Connection, create a Cloud/Firebase AI Logic kingdom, click Run and verify snapshots for a few minutes. Open another device as a signed-out visitor to confirm synchronized saved snapshots. Test a temporary network disconnect while the admin browser stays open: reconnect and wait for the automatic retry. Test a page refresh: sign in again and wait up to the old lease expiration. Explicitly Pause and reopen to confirm it does not restart. Test reset only with disposable simulations. All public readers and event archives consume Firestore quota; free services can be rate limited or unavailable.

## Offline test status

JavaScript syntax and static UI element references checked. The retained V9.1 mocked Firestore tests passed for expired-empty reset recovery, live reset lease protection, preserving existing records after partial reset, cancellation confirmation and recent-login checks, admin-only operations, fresh creation, daily usage accounting, flexible caps, automatic quota-wait recovery, stale runner fencing, and deliberate Pause. V9.3 local tests passed for uncapped defaults and more than six mock reservations per minute, optional budgets, structured AI-plan parsing/execution/persistence, continuous movement while a model request waits, social planning while routine work is in progress, genuine prefetched replies with no overlap, execution during quota waits and the Firebase structured-response schema shape. V9.2 previously passed continuous clock and speech timing tests. V10 local tests passed for life decline and recovery, completed and fallen endings, temporary duty takeover and AI claiming, witch arrival, courtship/rivalry/reconciliation, crown succession, old state migration, bounded key-event selection including final ending, and admin-only selected-record reads. The authenticated deployment, actual provider timing, App Check, production rules and real browser video encoding have not been verified against your account. The local Chromium binary was unavailable, so full browser rendering could not be tested here. No live Firebase data has been modified.
