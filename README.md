# myType — Type Fast. Aim Smart. Conquer Space.

myType is a futuristic, browser-based **3D space typing shooter game platform**.  
**Phase 1** delivers the complete brand identity, cinematic landing page, real Supabase authentication flows, protected pilot dashboard, PostgreSQL schema with Row Level Security, and modular engine contracts ready for Phase 2 Three.js / React Three Fiber gameplay.

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, React Router, Framer Motion, Lucide React, Modern CSS
- **Backend:** Supabase Authentication, PostgreSQL, Row Level Security (RLS)
- **3D Engine (Phase 2 Integration):** Three.js, React Three Fiber, Drei
- **Deployment:** GitHub + Vercel

## Project Structure

```text
mytype/
  public/
    branding/        # M+T monogram, favicon, and Concept 01 SVG artwork
    models/          # Reserved for Phase 2 GLTF/GLB assets
    textures/        # Reserved for Phase 2 textures & skyboxes
    sounds/          # Reserved for Phase 2 SFX & ambient audio
  src/
    components/
      common/        # BrandLogo, StarfieldCanvas, LoadingScreen, SpaceshipHeroVisual
      layout/        # Navbar, Footer, AuthLayout, DashboardLayout
      ui/            # Button, Input, Alert, SupabaseNotice, GoogleIcon
    contexts/        # AuthContext (session + profile management)
    game/            # Modular Phase 2 engine interfaces & roadmap metadata
    hooks/           # Shared React hooks
    pages/
      Landing/       # Marketing & product showcase
      Login/         # Email/password + Google OAuth login
      Signup/        # Full validation signup + verification confirmation
      ForgotPassword/# Forgot + Reset password flow
      AuthCallback/  # OAuth & email verification redirect handler
      Legal/         # Terms of Service & Privacy Policy
      Dashboard/     # Overview, Play Game preview, Modes, Leaderboard, Achievements, Statistics
      Profile/       # Editable pilot profile
      Settings/      # Persisted audio & theme settings
    routes/          # ProtectedRoute & PublicOnlyRoute guards
    services/
      supabase/      # Client, auth helpers, player data queries
    styles/          # tokens.css, global.css, components.css
    types/           # Database & domain TypeScript interfaces
    utils/           # Constants, validation, XP & stats helpers
  supabase/
    migrations/
      001_initial_schema.sql
      002_seed_achievements.sql
  .env.example
  vercel.json
```

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Supabase credentials:
   ```bash
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```
   > Without `.env` configured, the app still runs cleanly and displays a clear setup banner on auth screens. No fake authentication is ever simulated.
3. **Run development server:**
   ```bash
   npm run dev
   ```
4. **Type-check & build for production:**
   ```bash
   npm run lint
   npm run build
   ```

## Supabase Setup Guide

### 1. Create a Supabase Project
1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard) and click **New project**.
2. Choose your organization, project name (e.g., `mytype`), database password, and closest region.
3. Wait for the database to finish provisioning.

### 2. Obtain Project URL and Anon / Publishable Key
1. Open **Project Settings → API** (or **API Keys**).
2. Copy the **Project URL** into `VITE_SUPABASE_URL`.
3. Copy the **anon / publishable** key into `VITE_SUPABASE_ANON_KEY`.
4. **Never** expose or paste your `service_role` secret key into frontend code or `.env`.

### 3. Run Database Migrations
1. Open **SQL Editor** in your Supabase Dashboard.
2. Run `supabase/migrations/001_initial_schema.sql`.
3. Run `supabase/migrations/002_seed_achievements.sql`.

This creates `profiles`, `game_sessions`, `achievements`, `user_achievements`, `user_settings`, the `public_leaderboard` view, automatic signup provisioning triggers, and strict Row Level Security policies.

### 4. Enable Email Authentication
1. Go to **Authentication → Providers → Email**.
2. Ensure **Enable Email provider** is toggled on.
3. Optionally keep **Confirm email** enabled for production security (myType handles verification confirmation automatically).

### 5. Configure Redirect URLs
Go to **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:5173` (update to your production Vercel URL after deployment)
- **Additional Redirect URLs:**
  - `http://localhost:5173/auth/callback`
  - `http://localhost:5173/reset-password`
  - `https://your-domain.vercel.app/auth/callback`
  - `https://your-domain.vercel.app/reset-password`

### 6. Configure Google OAuth
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project → **APIs & Services → OAuth consent screen** and configure app name (`myType`), support email, and scopes (`email`, `profile`, `openid`).
3. Go to **Credentials → Create Credentials → OAuth client ID** → choose **Web application**.
4. Add your Supabase callback URI under **Authorized redirect URIs**:
   ```text
   https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback
   ```
5. Copy the generated **Client ID** and **Client Secret**.
6. In Supabase Dashboard, go to **Authentication → Providers → Google**, toggle it on, paste the **Client ID** and **Client Secret**, and save.

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/).
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings.
5. `vercel.json` is already included to rewrite SPA routes cleanly to `index.html`.
6. After deployment, add your production URLs to Supabase **Redirect URLs**.

## Phase 2 — 3D Game Engine Integration

The codebase includes decoupled interfaces in `src/game/` and reserved asset folders in `public/{models,textures,sounds}`. When ready to build the live 3D shooter:

```bash
npm install three @react-three/fiber @react-three/drei @types/three
```

Mount the Three.js/R3F canvas inside `src/pages/Dashboard/PlayGamePage.tsx` implementing `GameEngineAdapter` from `src/game/types.ts`, and persist completed sessions to `public.game_sessions`.

---

**myType — TYPE FAST. AIM SMART. CONQUER SPACE.**
