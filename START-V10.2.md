# BATTLEWORLD V10.2 — Firebase Spark, Lost Kingdom, flexible duration and buffered dialogue

**No Supabase, no Cloud Functions, no Cloud Scheduler, no Blaze, no external runner URL, no npm installation.** V10.2 uses Firebase Hosting, Firebase Authentication, Firestore, App Check and Firebase AI Logic (Gemini Developer API) in the administrator browser. Anyone can view saved kingdoms on supported modern browsers, including phones. One active kingdom runs at a time; other saved kingdoms remain independent.

## 1. Upload correctly (use your existing repository)

Your previous GitHub tree showed the actual project root nested inside the repository's top-level `public` folder. Its website files are at `public/public/`, relative to the GitHub root.

1. Pause any running older simulation and close old Battleworld administrator tabs.
2. Extract this ZIP. Open https://github.com/Harikrishnan-web/Battleworld, enter the **existing top-level public folder**, and upload the ZIP's **contents**, not another V9 folder.
3. Keep your existing `public/public/firebase.js` and `public/firestore.rules` in the GitHub repository. Neither file is included in this ZIP and neither should be overwritten.
4. The new `public/client.js`, `public/decision.js`, `public/boot.js`, `public/god.js`, `public/environment.js` and other frontend files go into the nested website directory. The new hosting-only `firebase.json` goes into the nested project root.
5. Old V8 `supabase/`, `sync-runner.mjs`, and `public/runner.js`, and old V7 `functions/` can be removed from the nested project root. They are not imported or deployed by V10.2. Do not remove your configured firebase.js. Do not deploy using the outer GitHub root's Firebase configuration.

Your existing firebase.js must export a CONFIG object containing firebaseConfig (apiKey, authDomain, projectId, appId), recaptchaSiteKey, and adminUid, as in V5 through V8. It may optionally contain model and replayProtection settings. V10.2 imports those identifiers, defaults to the eligible `gemini-3.5-flash-lite` model if no model is specified, and defaults to limited-use App Check tokens. The Gemini provider key is managed by Firebase AI Logic; it is never placed in the website.

## 2. Deploy Hosting ONLY

Use your already cloned Cloud Shell repository. Paste exactly:

```bash
cd ~/Battleworld &&
git pull --ff-only &&
cd public &&
test -f public/firebase.js &&
test -f public/boot.js &&
test -f public/client.js &&
test -f public/story.js &&
firebase deploy --only hosting --project battleworld-d6ea4
```

This command stops if the required files are missing. No other deployment or billing upgrade is needed. Visit https://battleworld-d6ea4.web.app and hard refresh (Ctrl+Shift+R). The footer should show **Spark edition · v10.2**. If a module cannot load, the startup screen reports an error instead of indefinitely displaying Connecting.

## 3. Firebase requirements (existing settings)

Keep your existing Firebase Spark project, registered web app, administrator user, App Check site key, authorized domains, and browser API restrictions. Firebase AI Logic must already be initialized with the **Gemini Developer API**, an eligible model and available free-tier quota. Enforce App Check for the AI Logic and Firestore resources where your configuration supports it, and retain provider rate limits. Do not place a private Gemini key in firebase.js. Do not enable the Generative Language API on the public browser key.

V10.2 requires the prior Spark/Hosting edition's **exact administrator UID write permissions** for simulation root docs, `state/private`, and events, with anonymous public read of root snapshots and admin-only archive/private reads. A private control record is stored at `simulations/battleworld-internal-control-v9/state/private` without a root document, so public collection lists cannot reveal its contents. Existing V5.2 rules support this schema. If you previously deployed V7's blanket deny-client-write rules, they will prevent V10.2 from saving (including the control record). In that case you must restore the earlier admin-only Spark rules once; do not make the database public-writable or disable App Check. This ZIP deliberately does not include or deploy rules or Firebase config. A rules denial is a configuration issue, not a transient retry issue.

This is a client-executed architecture. The Firebase Authentication UID and Firestore security rules enforce database authorization. The client guard is not an authoritative server-side AI authorization or hard quota boundary; a modified browser could attempt AI Logic requests, so use App Check enforcement and provider-side rate limits. There is no private Gemini key exposed in the application, but App Check is not an absolute guarantee that a public web app cannot be abused. Keep the admin account secure.

## 4. Start once, recover automatically

Sign in to God Control, select or create a kingdom with Firebase AI Logic, click **Run** once, and keep that authenticated administrator browser open. The runner lease and active intent are persisted transactionally. An administrator tab that reopens/signs in can automatically take over after the previous two-minute lease expires. Only one tab can own a kingdom; if another administrator is running it, wait or use deliberate Pause. Browsing another kingdom and exporting a video do not stop the active kingdom.

- Gemini uses each resident's individual personality to produce an immediate action, an optional short objective, and up to three structured follow-up tasks. The existing rules engine validates and performs those steps while the model is free to plan for other residents. Plans survive a saved checkpoint and are revalidated against the current world when executed. They are bounded to avoid indefinitely following stale instructions.
- A fair social scheduler creates opportunities for two or three available residents to gather with space between them. Quiet residents receive priority, and Nyra is prioritized when she arrives and at subsequent appropriate intervals. Gemini generates a coherent batch of 6–10 short lines using their individual personalities and current observations. Every participant must speak in each accepted batch. The separate planning lane continues individual AI decisions while the scene is prepared. The local executor plays validated model-authored lines in sequence, approximately 2–3.2 seconds each plus a short listening gap. It begins prefetching another batch before the current buffer is empty. Consequential actions are validated against the actual world at playback, not assumed. If circumstances change, invalid or stale lines are discarded and replanned.
- No fabricated model dialogue is used during a provider outage or quota wait. Buffered dialogue can still play and rules continue ordinary work. Actual AI latency can still cause gaps. 
- A pending Gemini request, invalid response, retry delay, or provider quota wait does not stop movement, existing model plans, basic routines, the simulated clock or speech timing. A malformed action receives one correction attempt where quota permits; if still invalid, it is skipped. Permanent AI setup errors remain visible for correction. Persistence failure or lease loss can still stop progress to protect saved records.
- The project-wide and simulated-day optional limits are displayed as **Unlimited** by default (zero is only an internal storage sentinel). Enter any positive whole number within JavaScript's safe integer range if you want a cap. Existing saved positive limits are preserved: press **Set Unlimited AI calls** to remove both limits for the selected kingdom. Provider quotas and Firebase limits still apply. The separate scene and individual planning lanes can each have one model request in flight. Routine execution and useful plans reduce unnecessary model calls; this is not a fixed daily call count.
- Routine upkeep is the fallback only when no model plan or active task is available. It performs basic needs and duties without fabricating model dialogue. Routine tasks can be interrupted by the planner, and an interrupted AI-plan task may be queued for later after a conversation.
- Firestore transactions save progress about every 30 seconds (more promptly for new archive events). Normal in-flight saves do not freeze movement. Actual persistence failures pause progress and retry with backoff. The world lease and transaction fence prevent an expired runner from writing over a new runner or reset.
- A deliberately pressed Pause saves and clears the persistent run intent, so it does not automatically restart. An ended simulation also stops automatically. Permanent errors (bad credentials, App Check denial, unsupported model, misconfigured rules) need correction, then retry after fixing. The connection test helps diagnose these rather than retrying impossible requests forever.
- A refresh or browser closure cannot be guaranteed to save the very last uncommitted ticks. After re-authentication, the latest committed checkpoint returns automatically when the lease expires. Admin sessions remain in memory, so refresh/closure requires sign-in, not repeated Run. A screen wake lock is requested where supported; it cannot override browser tab suspension, device sleep, or OS shutdown. Spark alone cannot execute when all administrator browsers are closed. Visitors remain read-only; they do not become untrusted compute runners.

## Lost Kingdom — one story, flexible active duration

Create a kingdom with any duration from 10 minutes through 365 days, expressed in minutes, hours or days. Examples: 10 minutes, 30 minutes, 1 hour, 1.5 hours, 7 days. The former simulated-day duration selector is gone; existing saves preserve their original total and internal clock. New eras use an internal day clock for the resource engine and archives only. This is active running time, not a wall-clock promise if the admin browser is closed or suspended.

- 0–12%: five brothers establish their duties and keep the castle alive.
- 12%: Nyra arrives automatically; the ancient law says her freely chosen spouse becomes king.
- 28%: courtship, ambitions and alliances become a focus of decisions.
- 50%: a contested crown (if no royal marriage), jealousy, rivalry and survival pressures develop. The siblings can negotiate, challenge, clash or reconcile.
- 78%: final reckoning; the model is directed to resolve remaining claims and protect the kingdom before the deadline.
- 100%: if the kingdom still lives, a single final king holds the crown; the reigning married brother retains it, otherwise the election or surviving heir resolves succession. If the kingdom falls, all remaining residents perish and the simulation ends early. 
- These are narrative milestones, not prewritten dialogue or forced romance. Nyra may freely accept or refuse a marriage proposal, and the others decide how to respond. A marriage immediately transfers the crown and increases rivalry; an actual fight, injury or death requires a valid AI action or survival failure. Specific marriages, fights, and dialogue depend on AI availability and character choices; peaceful endings with other survivors are possible.
- Life measures world health, supplies, stability, morale and castle infrastructure. Sustained failures reduce it to zero; better conditions allow recovery. Fallen kingdoms stop and record the ending. Deceased residents' duties receive temporary caretakers; AI can claim vacant roles permanently. Final highlights include the actual ending.

## Key-event video (not continuous footage)

From any saved kingdom, sign in as administrator and click **Highlights** in the world header or **Download highlights** in its simulation card. When the kingdom ends, **Download final highlights** appears in the ending panel. The final archive includes the ending. A live simulation can also produce a highlight reel through its latest committed checkpoint.

V10.2 maintains a small, bounded index of significant event metadata as part of the existing private simulation state, with no new collections or rules. The reel selects up to 32 chronological clips: the founding and ending, arrivals, deaths, crown changes, relationships, disputes or reconciliation, major crises, life transitions, representative conversation and important work. It skips ordinary days and AI errors. Selection is automatic and may omit repeated events or dialogue. It renders animated castle snapshots and recorded event text, not a screen recording or invented audio. Each clip lasts around 2.8–6.5 seconds (ending 6 seconds), for a maximum of approximately 3.5 minutes.

New V10.2 kingdoms normally fetch only the selected event documents, not their entire archive. Older saved kingdoms that lack a complete V10.2 highlight index remain compatible: their first or subsequent highlight export scans the full older archive to choose the key events. This can use additional Firestore reads for long legacy simulations. The full JSON archive remains a separate administrator download. No video file is stored in Firestore; compatible browsers encode the reel locally as WebM or MP4. Keep the export tab visible until the download finishes. Actual MediaRecorder format support depends on the browser.

## 5. Delete simulation data

Sign in recently (within 15 minutes), download any desired archives, then type DELETE ALL SIMULATIONS in God Control and press the red button. The client first transactionally invalidates active run intent/leases and locks new creation. It deletes the listed saved simulation roots, each known private state document, and their event archives in bounded batches. The reserved control record and AI-usage counters, Auth accounts, Firebase project, unrelated collections, credentials and Hosting remain. Old orphan documents without a simulation root, or manually created subcollections outside the app schema, cannot be discovered by this browser reset; inspect those separately in Firestore console if needed. Root documents are deleted last to avoid leaving new orphan state/event data.

Reset is permanent, not atomic. V10.2 retains recovery of an abandoned reset lock without deleting additional data. An explicit reset is never triggered automatically by opening the app. Confirmation and recent-login checks are client safeguards; the actual authorization boundary is your exact UID Firestore rules.

## 6. Fix the disabled New / + button after an interrupted reset

The V9 message “Data reset in progress. Finish the reset before running.” indicates a saved reset lock, not necessarily an active deletion job.

1. Deploy V10.2 and sign in as administrator. A previous reset lease might last up to two minutes.
2. If Firestore confirms that no simulation root documents remain, V10.2 automatically clears the expired reset lock. Click **+ New** to create a simulation.
3. If saved kingdoms remain, open God Control and scroll to **Interrupted reset**. Click **Check and unlock if empty** to recheck. If it still reports saved kingdoms, type **STOP RESET** and click **Cancel interrupted reset**. Sign out and back in first if your sign-in is more than 15 minutes old.
4. Cancellation only clears the abandoned lock and invalidates old runners. It preserves the remaining records; it cannot restore records that were already deleted. It will not override a live reset lease. Do not use the red deletion button unless you deliberately want to delete every remaining kingdom.

The control document stays at the existing V9 path, so this update repairs the old lock rather than abandoning it in a new database record. Existing Firebase settings and security rules stay unchanged.

## 7. Test after deployment

Sign in, click Test AI Connection, create a Cloud/Firebase AI Logic kingdom, click Run and verify snapshots for a few minutes. Open another device as a signed-out visitor to confirm synchronized saved snapshots. Test a temporary network disconnect while the admin browser stays open: reconnect and wait for the automatic retry. Test a page refresh: sign in again and wait up to the old lease expiration. Explicitly Pause and reopen to confirm it does not restart. Test reset only with disposable simulations. All public readers and event archives consume Firestore quota; free services can be rate limited or unavailable.

## Offline test status

Local syntax and DOM ID checks passed. A mocked AI ten-minute run completed all four story milestones, and every resident, including Nyra, spoke. Tests also checked 10/30/60-minute and one-day exact deadlines, legacy duration migration, voluntary marriage-based crown transfer, contested succession, kingdom collapse, unlimited and custom budgets, model-independent clock advancement, non-overlapping speech and saved scene buffers. Mock model results verify the rules and playback, not Gemini's real-world creative output. Existing life and highlight-export functionality is retained; actual App Check, Gemini response times and quota, authenticated production Firestore rules and browser video encoding must be tested in your deployed app. No live Firebase data has been modified.
