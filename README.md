# Application tracker

A single-user tracker for internship and job applications, usable offline across phone and laptop. React + TypeScript + Vite + Tailwind CSS v4 + Firebase (Auth, Firestore, Hosting). The status-flow chart at `/flow` is an SVG Sankey built with d3-sankey.

Live: https://yet-another-tracker-ea2c3.web.app

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create the Firebase project

1. Go to the [Firebase console](https://console.firebase.google.com/) and click **Add project**.
2. Create a web app in the project (**Project settings → General → Your apps → Web**). Copy the config values into `.env.local` (see below).
3. Create a **Cloud Firestore** database (**Build → Firestore database → Create database**). Choose production mode; you'll publish rules in the console in step 6.
4. Enable email/password sign-in: **Build → Authentication → Sign-in method → Email/Password → Enable**. Save. Google sign-in can be enabled too (see below).
5. Create your account manually: **Authentication → Users → Add user**, enter your email and a password. There is no registration page in the app.
6. Open **Authentication → Users**, copy your user's **UID**. In **Firestore → Rules**, paste the following with that UID and click **Publish**:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /applications/{docId} {
         allow read, create, update, delete: if request.auth != null
           && request.auth.uid == 'YOUR_UID';
       }
     }
   }
   ```

   The tracked `firestore.rules` stays as the placeholder `REPLACE_WITH_YOUR_UID`. Never commit a real UID or `.env.local` — the rules published in the console are the live ones.

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in the values from step 2:

```bash
cp .env.example .env.local
```

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_LOCAL_ONLY=false
```

`.env.local` is gitignored. The values are exposed in the browser bundle by design — your data is protected by Firestore security rules, not by hiding config.

### 4. Deploy hosting (optional)

The Firebase CLI is bound to project `yet-another-tracker-ea2c3` via the committed `.firebaserc` (alias `default`). For a fresh clone with a different project, run `firebase use --add` first. To publish a new build:

```bash
firebase login
npm run build
firebase deploy --only hosting
```

Never run plain `firebase deploy`: it would also deploy the tracked placeholder `firestore.rules` and lock you out. Rules are published separately in the console (step 6). `firebase.json` adds standard security headers and a single-page-app rewrite to `/index.html`.

### 5. Run locally

With Docker (no local Node install needed):

```bash
cp .env.example .env.local      # fill in your Firebase config
docker compose up --build
# open http://localhost:5173
docker compose down             # stop
```

The container bind-mounts your source files and reads `.env.local` at runtime; no keys are baked into the image. Use `VITE_LOCAL_ONLY=false` to connect to Firebase. Use `docker compose up --build -d` to run in the background and `docker compose logs -f web` to see output. Recreate the container after editing `.env.local` (`docker compose up -d --force-recreate`).

Or, without Docker:

```bash
npm run dev
```

### Local-only mode

`VITE_LOCAL_ONLY=true` (the default in `.env.example` for a fresh clone) skips Firebase and sign-in entirely: there is no login screen, and applications are kept in that browser's `localStorage`. Data does **not** sync across devices in this mode, and the Firestore rules are never used. The deployed app uses `false`.

To use Firebase locally, set `VITE_LOCAL_ONLY=false`, fill in the Firebase values in `.env.local`, and recreate the container (`docker compose up -d --force-recreate`).

### Google sign-in (optional)

Enable Google under *Authentication → Sign-in method* in the Firebase console. Sign in with your password first, then click **Link Google** once in the header. Afterwards **Sign in with Google** uses the same account, so the Firestore rules need no changes.

Signing in with Google before linking creates a separate Firebase user that the rules deny. If that happens, sign out, sign in with your password, link Google, then try again.

## Scripts

```bash
npm run dev      # dev server
npm run build    # type-check + production build
npm run lint     # oxlint
npm test         # aggregation + CSV escaping checks
npm run preview  # serve the production build locally
```

## Data model

One document per application in the `applications` collection:

| Field | Type | Notes |
|---|---|---|
| type | string | `internship` or `job` |
| company, role | string | Required |
| contactName, contactEmail, contactPhone | string? | Optional |
| location, workMode, salary, source | string? | Optional; `workMode` is `onsite`/`hybrid`/`remote` |
| status | string | Current status |
| history | array of `{ status, date }` | Appended on every status change |
| dateApplied | string | `YYYY-MM-DD` |
| notes, link | string? | Optional |
| created_at | Timestamp | Server timestamp |
| deleted_at | string \| null | Soft delete |

Statuses: Applied → Screening → Assessment → Interview → Offer → Accepted, plus terminal outcomes Rejected, No response, Withdrawn.

## Project structure

```
src/
├── components/       # Header, ProtectedRoute, ApplicationForm
├── lib/              # Firebase/auth, data helpers, status flow, CSV, local-only store
├── pages/            # Login, Applications, Flow
├── App.tsx
├── main.tsx
└── index.css
tests/                # Node test runner checks
```

Root files: `Dockerfile`, `compose.yaml`, `.dockerignore`, `firebase.json`, `firestore.rules`, `.env.example`, `.firebaserc`.

Firestore uses persistent IndexedDB caching (`persistentLocalCache` with `persistentMultipleTabManager`) and `onSnapshot`, so the list works offline and updates live across tabs/devices.
