# BATTLEWORLD V10.7 — In-site story replay

An overlay update for V10.6. **Do not replace or delete** the existing
`public/firebase.js`, `firestore.rules`, or `firebase.json`. None is included.
The underlying AI, five duty systems, story and security permissions are retained.

## Install
Merge the ZIP contents into the existing Firebase project directory (in the
user's nested GitHub repository, the outer `public` folder). The inner
`public/` is the hosted application. Upload/commit the replacement files
to GitHub. In Cloud Shell:

```bash
cd ~/Battleworld &&
git pull --ff-only &&
cd public &&
node check.mjs &&
firebase deploy --only hosting --project battleworld-d6ea4
```

Refresh with Ctrl+Shift+R. The footer should say v10.7. No Firebase rules are
deployed; there are no new services, configuration keys or backend functions.

## Watch a kingdom again
Sign in as administrator and click **Replay** in the selected kingdom heading,
**Replay key events** on its library card, or **Replay final story** once it ends.
The player reads the last committed archive cutoff. Live running, AI decisions
and saves continue independently. Opening/closing replay never starts, pauses,
writes or rewinds a real simulation. There is no video or JSON download.
For long running kingdoms, save completion may be a little behind live activity;
close and reopen replay to include newer committed events.

The player selects at most 32 key records: founding, arrivals, courtship,
marriage, crown changes, significant dialogue, conflicts, deaths, duty crises,
recoveries and outcome, as available. Routine small talk and ordinary meetings
are skipped. It animates recorded sprites and weather and displays the exact
saved event narration or spoken words, with kingdom life, current king and
living population at that moment. The event list, slider, previous/next, play,
pause, restart and 0.75x–2x speed controls allow viewing at your pace.

Replay is a **condensed visualization of event snapshots**, not continuous footage
or a deterministic simulation rerun. Characters remain at recorded coordinates;
poses may be animated. Skipped time is not fabricated. The existing archive is
used, so no video encoding or extra media storage is needed, and replay makes no
Gemini requests. Current indexed kingdoms use one saved-state read and up to 32
event reads per replay. Older saves without a complete index may require reading
their full archive once per replay to select highlights. Firebase read quotas
still apply.

Existing Firestore rules keep event documents private. The historical replay is
therefore administrator-only, exactly like the prior export. Public visitors
retain their existing read-only live world/chronicle view without logging in.

## Tests
`node tests/replay.mjs` — selection, playback controls, recorded source immutability,
snapshot reconstruction, missing record detection.
`node tests/duties-novelty.mjs` — single-duty collapse, recovery, advantages,
novelty and individual AI replies.
`node tests/smoke.mjs` — previous ten-minute story regressions, spectator playback,
and mocked archive saves.
All tests are local and make no AI requests.
