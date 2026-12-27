# BATTLEWORLD — Firebase Hosting edition (v5.2)

A modular, browser-based kingdom simulation with six independently prompted adult robot characters, an animated castle, dialogue, survival, succession, multiple saved kingdoms, and downloadable reconstructed event videos.

## Minimal repository layout

```
battleworld/
  firebase.json          Firebase Hosting configuration and browser headers
  firestore.rules        Administrator authorization and bounded queries
  README.md              This guide
  public/                ONLY this folder is deployed by Firebase Hosting
    index.html
    style.css
    environment.js       Castle and validated simulation actions
    god.js               Dashboard and administrator controller
    firebase.js          The only application configuration + AI adapter
    chronicle.js         Video and JSON export
    agents/
      harikrishnan.js
      jeeva.js
      akshay.js
      avaninth.js
      girijan.js
      witch.js
```

No npm dependencies, build process, GitHub Pages deployment, test files, or .gitignore are required. Upload the contents of this folder to the GitHub repository root, keeping the public/ directory intact. Do not upload the ZIP itself. The public repository does not hide or prevent copying source code. Choose a license in GitHub if you want to grant others explicit reuse rights.

## 1. Prepare Firebase

Create a new project at https://console.firebase.google.com/. Keep Spark initially if the required services and your model are available within their no-cost quotas. Register a Web app. Copy its Firebase web config and exact project ID.

- **Authentication:** Enable Email/Password only. Create your administrator manually under Users, choose a new unique password privately, and copy the UID. Under Authentication Settings → User actions, disable end-user account creation and deletion if offered. Check there are no other accounts; do not enable anonymous or unnecessary providers. This is important because AI Logic authenticated-users mode is project-wide, not a per-UID authorization rule. The frontend is not a security boundary.
- **Firestore:** Create the default Standard database in production mode. Replace REPLACE_WITH_ADMIN_UID in firestore.rules with the exact administrator UID. Publish the file in the Firestore Rules tab, or deploy it using the command below. Rules permit publicly readable snapshots with bounded list requests (40), exact-UID-only writes and private state/archive reads; archive list requests are capped at 250. A public snapshot includes recent dialogue, not entire private memory. Do not include personal data in character narratives. The bounded queries limit one query, not total reads or abuse.
- **AI Logic:** Set up Gemini Developer API (not Vertex/Agent Platform for this adapter). Enable authenticated-users mode under AI Logic → Settings. The default model is gemini-3.5-flash-lite; check your project's current supported models and quotas.
- **App Check:** Google Cloud Fraud Defense / reCAPTCHA Enterprise → create a score-based Website key. Register only YOUR_PROJECT_ID.web.app and YOUR_PROJECT_ID.firebaseapp.com (or the actual production domain). Never add localhost to this production key. Firebase App Check → Apps → register the existing web app with the site key. Keep AI Logic baseline enforcement enabled. Verify legitimate traffic and enable Firestore enforcement. Enforce Authentication App Check if offered/compatible after testing legitimate sign-in.
- **API restrictions:** In Google Cloud Credentials, confirm that the Firebase browser key is restricted to the Firebase services needed by this app, including AI Logic. Do NOT grant the public key direct access to the Generative Language API; never copy a private Gemini API key from Cloud console. See https://firebase.google.com/docs/projects/api-keys. If you add website referrer restrictions, test both Firebase-hosted domains; do not remove required APIs.

## 2. Configure one JavaScript file

Open public/firebase.js and replace ONLY the CONFIG object values at its top. Keep the adapter below it.

```js
export const CONFIG = {
 firebaseConfig: {
  apiKey: "YOUR_FIREBASE_WEB_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_WEB_APP_ID"
 },
 recaptchaSiteKey: "YOUR_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY",
 adminUid: "YOUR_FIREBASE_AUTH_ADMIN_UID",
 model: "gemini-3.5-flash-lite",
 replayProtection: true
};
```

The web API key, reCAPTCHA site key, UID, and project ID are intentionally public identifiers. The Firebase SDK sends authentication and App Check credentials automatically. This app uses in-memory Authentication persistence so a reload requires a fresh administrator login, does not manually persist or export credentials, and requests limited-use App Check tokens for model calls by default. The runtime checks the administrator UID before any privileged operation. The SDK itself manages its own App Check state; never expose debug tokens. Never paste a provider secret, password, service account, ID/refresh/access token or private key into code, GitHub, a God event or a character prompt. No .gitignore is supplied by request: be careful what you upload.

**Replay protection:** The SDK is configured to request limited-use tokens with `replayProtection: true`. First verify AI calls using baseline App Check protection, then enable replay protection in the AI Logic App Check settings after confirming legitimate requests are accepted. One-time attestation can add latency and consume more reCAPTCHA quota. If you choose regular session tokens instead, set `replayProtection: false` and do not enforce replay protection; retain baseline enforcement. https://firebase.google.com/docs/ai-logic/app-check

## 3. Upload and deploy

Upload the complete repository layout to GitHub, including firebase.json, firestore.rules and public/. No build step. The Hosting config publishes only the public/ folder, not the root rules or documentation. GitHub Pages is not required. Classic Firebase Hosting is the target, not Firebase App Hosting.

Open https://shell.cloud.google.com/ and clone your public repository, replacing placeholders:

```bash
git clone https://github.com/YOUR_USERNAME/battleworld.git
cd battleworld
firebase deploy --only firestore:rules,hosting --project YOUR_PROJECT_ID
```

Review your project ID and administrator UID before pressing Enter. This deploys the updated rules and site into the named project; it does not delete existing Firestore records. If you have already published these same rules manually, `firebase deploy --only hosting --project YOUR_PROJECT_ID` deploys the website alone.

Open https://YOUR_PROJECT_ID.web.app. Use a matching domain in App Check and Firebase Auth Authorized domains. For future updates, commit the desired changes, then run `git pull` and the same deploy command. If you only changed the UI, use --only hosting.

## 4. Test the simulation

In an unconfigured copy use a local web server in the repository root: `python -m http.server 8000 --directory public` and visit http://localhost:8000. That is clearly labeled local rules demo, not a real connection. Do not use a production key on localhost. Partially filled config stops with a configuration error.

On the deployed site, select God control, sign in with the administrator account, click New, and select Firebase AI Logic. Suggested first run: one simulated day, 10 minutes per day, AI call budget 50, witch arrival on day 1. Click Resume. The five brothers have separate personalities, memories and decisions; Nyra becomes active on arrival. The scheduler asks the shared Gemini model for a decision using the selected resident's individual context. The engine validates the returned action; regular decisions and conversation turns are not predetermined. Invalid/failed model responses pause the simulation rather than silently falling back to rules. The code caps model output at 512 tokens, rejects unexpected action types, keeps a 24-request/minute local guard and a per-world call budget; these are ONLY client-side safeguards, not enforceable provider quotas. Set real server-side rate limits and monitor actual Firebase, Gemini, Firestore and App Check usage.

Check a public incognito session can watch, cannot create/run/edit/export, and that a wrong UID cannot access private Firestore state. Test App Check, authenticated-only AI calls, disabled account creation and database query limits. Test two independent kingdoms and one video export. The archive is reconstructed from all recorded events up to a committed sequence, not continuous footage. The admin can download per kingdom; exporting a currently running kingdom pauses and saves it.

## Security boundaries — read before publishing

- Firebase Hosting serves static source, including the public web config. Source can be copied. Private Gemini provider keys are **not** in the browser or repository. Firebase controls the provider key; the browser SDK uses Auth and App Check tokens.
- In-memory administrator sign-in, limited-use token requests, sanitized error notices, bounded query rules, administrator-only private reads/writes, transaction leases, validated AI output and safe basic Hosting headers are included in code. The headers include partial CSP restrictions (not a comprehensive script policy), framing prevention, no-sniff and permission restrictions. Firestore rules become active only when published. App Check and authenticated-users mode become security enforcement only when configured in Firebase.
- Disabling self-service sign-up and unnecessary sign-in providers, restricting key APIs and reCAPTCHA domains, App Check enforcement, provider quotas, and Google/GitHub account MFA reduce abuse risk. Review unexpected users, keys and traffic. Enable no-cost quotas/monitoring as appropriate; no free-tier guarantee for weeks or years of AI usage. Local call budgets are not protection against modified clients.
- A frontend-only architecture cannot guarantee copied code or stolen session credentials cannot abuse the services. Firebase AI Logic's authenticated-users mode is not an exact per-admin UID rule. For strict server-authorized inference, a continuously running world, and trusted rate limits, move the runner and model call to a server-side backend such as Cloud Run or Cloud Functions, validate Auth and App Check on every request and keep provider credentials there. That architecture is not included; it may require Blaze billing.
- The administrator browser must remain active. When paused or closed the world stops advancing; saved state resumes later. An abrupt close can lose the most recent unsaved events. Pause & save first. Actual Firebase integration, security-rule deployment and browser video encoding must be verified in your own project. Automated logic/controller checks use mocked DOM and Firebase interfaces, not a production Firebase account.

Official references:
https://firebase.google.com/docs/hosting/quickstart
https://firebase.google.com/docs/ai-logic/security-checklist
https://firebase.google.com/docs/ai-logic/auth-mode
https://firebase.google.com/docs/auth/web/auth-state-persistence
https://firebase.google.com/docs/firestore/security/rules-query
