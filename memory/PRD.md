# CreatorHub.AI — Product Requirements Doc

## Original problem statement
Build a SaaS platform called CreatorAI Studio (rebranded by user to **CreatorHub.AI**), inspired by NAS.IO. Allow users to create Hollywood-quality marketing videos, product ads, social content, UGC, explainers, cinematic commercials and AI-generated brand content using OpenAI-powered workflows. Tech stack: React + Tailwind + Framer Motion + ShadCN UI + FastAPI + MongoDB.

## User personas
1. **In-house brand marketer** — needs cinematic ads weekly, no production budget.
2. **Solo creator / agency** — spins up multi-variant ads in minutes for clients.
3. **Founder pitching investors** — needs a polished product narrative trailer.
4. **Platform admin** — manages credits, users, projects and OpenAI API keys.

## Core requirements (static)
- Cinematic dark-mode marketing landing page.
- JWT email/password auth + admin role.
- Dashboard with sidebar (Notion/Linear inspired).
- AI Script Generation (GPT-5.2).
- AI Scene Builder (6 cinematic scenes).
- AI Voiceover via ElevenLabs.
- AI Scene Image via gpt-image-1.
- **Sora 2 native video generation (per scene) using user-supplied OpenAI key.**
- **FFmpeg final-cut export (Ken Burns + voiceover MP4).**
- **Admin Panel at /admin (overview, users, projects, API-keys management).**

## What's been implemented

### v1 — Feb 8, 2026
- Cinematic landing page (hero, marquee, showcase, how-it-works, bento, testimonials, pricing).
- JWT auth (signup/login/me) with bcrypt + pyjwt.
- Dashboard layout w/ Notion-style sidebar.
- Project creation form + Script (GPT-5.2) + Scenes + ElevenLabs voiceover + gpt-image-1 scene images.
- Templates marketplace (8 categories), Voice library, stubs for Brand/Actors/Exports/Settings.

### v2 — Feb 8, 2026
- ✅ **Sora 2 video generation** per scene via direct OpenAI REST (`POST /v1/videos` + polling). Uses user-owned OpenAI API key (NOT Emergent).
- ✅ **FFmpeg-based final-cut export** — concatenates scene images with zoompan Ken Burns 5s clips, overlays ElevenLabs voiceover, outputs 1280×720 MP4 (background task with status polling).
- ✅ **Admin Panel at `/admin`** (admin role required):
  - `/admin` — Mission Control with 5 KPI cards.
  - `/admin/users` — All users table with role badges.
  - `/admin/projects` — All projects across the platform.
  - `/admin/settings` — Bring-your-own OpenAI key management (DB override on top of env; masked display).
- ✅ Auto-seeded admin: `admin@creatorhub.ai / Admin@2026` (configurable via env).
- ✅ Static media mount at `/api/media/*` for video & export files.
- ✅ "Open Admin Console" link surfaces in the dashboard sidebar only for admins.

### v3 — Feb 8, 2026
- ✅ Removed AI Actors tab from dashboard sidebar (deferred to long-horizon backlog).
- ✅ **Brand Assets page** at `/dashboard/brand` — NAS.IO-style brand kit editor with: logo upload (drag-drop, ≤2MB PNG/JPG/SVG, preview & replace), brand name, tagline (120-char counter), website, voice tone, primary + accent color (color picker + hex + 10 preset swatches), and a live cinematic preview card that mirrors the future end-card. Persisted per user via GET/POST/DELETE `/api/brand-kit`.
- ✅ **Video Exports page** at `/dashboard/exports` — lists all the user's rendered MP4s with inline video players + per-card download buttons; shows currently-rendering projects with spinners; empty state with CTA back to Studio.

## Admin access
- URL: `/admin`
- Email: `admin@creatorhub.ai`
- Password: `Admin@2026`
- Configurable via backend `.env` keys `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## Prioritized backlog (P0/P1/P2)

### P0
- Watch the user's OpenAI account for Sora 2 access — Sora is an org-gated model; if the user's account doesn't yet have Sora access the endpoint will return 403/insufficient_quota gracefully.

### P1 — next features
- Encrypt OpenAI key at rest in MongoDB (currently plaintext in settings collection).
- Auth-gate export downloads via signed URLs (currently `/api/media/*` is public if URL guessed).
- Stripe billing for credits + plan upgrades.
- Project deletion / duplication from UI.
- Concurrency control for FFmpeg (dedicated executor instead of default threadpool).

### P2 — long horizon
- AI Avatar / presenter generation with lip-sync.
- Multi-language voice cloning.
- Agent orchestration layer (script → director → scene → voice → quality agents).
- Brand Kit module (logos/palettes/fonts auto-applied).
- Team seats / collaboration.

## Architecture notes
- Backend `/app/backend/server.py` (~810 lines — recommend splitting into routers when adding more features).
- MongoDB collections: `users`, `projects`, `settings`.
- Sora 2: direct httpx calls to `api.openai.com/v1/videos`. Job ID + status stored in `project.scene_videos[idx]`.
- FFmpeg: subprocess via `asyncio.run_in_executor`, output `/app/backend/media/exports/{id}.mp4`.
- Static media: FastAPI `StaticFiles` mounted at `/api/media`.
- Frontend: React Router v7, axios with JWT interceptor (`chai_token`), framer-motion, sonner.

## Test credentials
See `/app/memory/test_credentials.md`.
