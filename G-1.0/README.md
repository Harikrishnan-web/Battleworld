# BATTLEWORLD

An original 2D multi-agent pixel-art castle simulation built with plain HTML, CSS, modular ES JavaScript, and HTML5 Canvas. Designed to run directly on **GitHub Pages** with zero build step, no backend server, no local AI installation, and no external dependencies.

## Features

- **Detailed Pixel-Art Castle (14 rooms + connecting corridors)**: Throne Room, 5 themed private bedrooms, Library, Kitchen, Dining Hall, Music Room, Workshop, Training Ground, Courtyard (with animated fountain), and Garden (with trees, pond, and flowers).
- **5 Independent Agents with Custom Animated Pixel-Art Sprites**:
  - **Harikrishnan** — Initial king, creative problem solver and inventor who sometimes causes workshop mishaps and calls for help.
  - **Jeeva** — Silent male athlete with strong soft skills; speaks rarely but meaningfully and steps up during heavy crises.
  - **Akshay Khanna** — Lazy but occasionally brilliant; naps and reads until spotting an overlooked detail that saves supplies.
  - **Avaninth Sugunan** — Intelligent comedian who lifts castle morale with clever shark jokes and laughter.
  - **Girijan** — Calm, philosophical, practical problem solver and musician who plays lute melodies and tends the garden.
- **Full Animations**: `idle`, `walking`, `talking` (speech bubbles), `sleeping` (`Zzz`), `laughing`, `thinking`, and unique `personal` activities (wrench/sparks, barbell workout, book reading, stand-up gestures, lute with floating music notes), plus a visible crown on the reigning king.
- **Real Pathfinding & Physical State**: BFS pathfinding through doorways and corridors with wall collision detection. Agent actions physically change **Food**, **Power**, **Water**, **Energy**, **Hunger**, **Social**, **Focus**, **Mood**, and **Relationships**.
- **Memories, Relationships & Royal Elections**: Click any resident on the canvas or sidebar to inspect their memories and relationship scores. Elections run every 3 in-world days (or anytime via **Call Election** in the GOD Console) and can transfer the crown.
- **GOD Console & Dynamic Atmosphere**: Trigger **Thunderstorm** (rain & lightning), **Power Failure** (torches out & blackout), **Shortage**, **Calm / Feast**, **Call Election**, **Chaos Spark**, or broadcast a skyward omen. Includes a full day/night lighting cycle.
- **Optional Secure Online LLM**: Works 100% standalone by default. Click **LLM** in the top bar to optionally connect an OpenAI-compatible HTTPS endpoint (a CORS-enabled proxy is strongly recommended for public GitHub Pages sites so private keys are never exposed). Keys are stored only in `sessionStorage` and are never hardcoded or committed.

## Exact File Structure

```text
index.html
style.css
environment.js
god.js
agents/
  harikrishnan.js
  jeeva.js
  akshay.js
  avaninth.js
  girijan.js
README.md
```

## Deploy to GitHub Pages

1. Create a new GitHub repository and push all files above to the root of `main` (keep the `agents/` folder intact).
2. Open **Settings → Pages** in the repository.
3. Under **Build and deployment**, select **Deploy from a branch**, branch **`main`**, folder **`/ (root)`**, and click **Save**.
4. Visit your live `https://<username>.github.io/<repo>/` URL. Everything uses relative paths (`./...`) and standard browser ES modules.

## Local Preview

Because browsers restrict ES modules over `file://`, preview locally with any static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
