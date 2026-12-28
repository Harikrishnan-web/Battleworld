# BATTLEWORLD V10.8 — Branching kingdoms + public replay

This ZIP includes the hosting-only **firebase.json**. It intentionally does not
include **public/firebase.js** or **firestore.rules**. Keep the existing
Firebase web configuration and deployed security rules. No Cloud Functions,
Supabase or new credentials are needed.

## Upload and deploy
Merge this ZIP into the Firebase project directory in your GitHub repository.
The included firebase.json, check.mjs and public/ directory must be siblings;
public/index.html must contain v10.8. In the usual repository layout, upload
firebase.json and check.mjs at the root and merge public/ into the root public/
folder. If using the older nested layout, merge into the outer public/ folder
so public/public/index.html is the actual hosted app. Do not create another
version-named directory in your repository. Preserve the existing firebase.js.

After committing the files on GitHub:

```bash
cd ~/Battleworld &&
git pull --ff-only &&
if [ -f firebase.json ] && grep -q 'v10.8' public/index.html 2>/dev/null; then
  echo "Using repository root"
elif [ -f public/firebase.json ] && grep -q 'v10.8' public/public/index.html 2>/dev/null; then
  cd public
else
  echo "V10.8 hosting root not found. Check where you uploaded firebase.json and index.html."
  exit 1
fi
node check.mjs &&
firebase deploy --only hosting --project battleworld-d6ea4
```

Refresh with Ctrl+Shift+R; the footer should read v10.8. If Git refuses to pull
because an untracked locally-created firebase.json would be overwritten, move
that file to a backup outside the repository, then pull again. Do not delete
firebase.js or edit the security restrictions. The hosting configuration excludes
functions, tests, hidden files and credential file extensions from Hosting.
No local rules file is required for the hosting-only deploy.

## Different outcomes
A fresh seed gives every new kingdom different initial traits, relationships,
strength, strategy, charisma, empathy, ambition and resilience. The six
personality archetypes retain their distinct skills, but their specific values
and starting relationships vary. A persisted random draw counter prevents
refreshing the browser from rerolling an existing kingdom.

The Lost Kingdom has an overall premise, not a forced ending: Nyra may arrive,
the brothers may confess and she may choose a partner. Scheduled opportunities
are varied slightly in timing and order. A royal marriage transfers the crown
immediately but subsequent elections can elect a different ruler. Elections count
actual AI votes and fill missing ballots using trust, skill, ambition and
randomized preferences. Ties are not resolved by age or an automatic incumbent.
Two brothers can confront one another with weighted combat odds, not a fixed
winner. Reconciliation, personality, trust and kingdom health influence whether
they continue fighting or end the dispute. On the unresolved war branch the
last surviving brother takes the crown; Nyra may be alive or dead. A peace
branch has one recognized ruler while multiple brothers can survive. A failed
kingdom can fall early, ending the story. The simulation ends at its chosen
duration if it has not already fallen.

The environment independently introduces variable natural circumstances, even
with no God input. The severity and effects of storms, damage, shortages and
accidents depend on current world conditions and seeded variation. Accidents
may injure or kill any vulnerable resident including Nyra. Her death can prompt
peace or new rivalry. God's events introduce circumstances; the engine still
validates all AI choices and determines outcomes through actual game state.

This remains a hybrid simulation: the director ensures opportunities occur
within the selected duration, while decisions and state determine which
branch happens. Procedural dialogue may still show recognizable patterns if
Gemini is unavailable. Nothing guarantees a unique result every time by chance.
For a fresh comparison, create a **new kingdom**; existing saves retain their
existing seed, history and previous outcomes.

## Public replay
All visitors, without signing in, can open Replay for new V10.8 kingdoms.
At each normal save the public world snapshot contains up to 32 sanitized key
event frames (explicit allowlists for world fields, sprite poses and public
event text). Private memories, prompts, plans, trust, replay candidates and
full event documents remain private. No new collection, rule change or
additional AI call. Replay reads one committed public snapshot and does not
modify the running simulation. The small bounded payload increases public
snapshot size and spectator bandwidth versus V10.7; no video is stored.

Older kingdoms have their historical frames in admin-only documents: an
administrator should pause the older kingdom (or use a completed kingdom),
sign in and click Replay once. The app publishes the sanitized selected frames
through an admin-only transaction which checks the same committed sequence and
rejects active kingdoms. After that, visitors can replay it without sign-in.
Updates from active migrated kingdoms may initially contain only new key events
until the older history is published.

## Tests
Run `node tests/replay.mjs`, `node tests/public-replay.mjs`,
`node tests/duties-novelty.mjs`, `node tests/branches.mjs`,
`node tests/nyra-branch.mjs`, and `node tests/smoke.mjs`.
All are local tests with no real Firebase or Gemini requests. The latter
seed sweep confirms differing outcomes across reproducible simulated eras.
Existing Spark execution still needs an authenticated admin browser open.
