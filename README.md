# Mark & Desiree Wedding — Digital Invitation & RSVP Website

> **Wedding Date:** Tuesday, May 11, 2027 (Asia/Manila)  
> **Tagline:** *Together, Forever Begins.*

A full-stack, vintage scrapbook-style wedding invitation and RSVP web application built with **Nuxt 3**, **TypeScript**, **Tailwind CSS**, **GSAP**, and **Supabase** (PostgreSQL, Auth, Row Level Security, and Storage), ready for deployment on **Vercel**.

---

## Official Wedding Color Palette

| Color | Hex | Usage |
| :--- | :--- | :--- |
| **Navy Blue** | `#192F4F` | Dominant scrapbook backdrop & stationery ink |
| **Burnt Orange** | `#C65D32` | Envelope, satin ribbon bow, floral highlights, active states |
| **Rust** | `#994A32` | Primary stationery buttons, rose accents, section headings |
| **Champagne** | `#E0D5B2` | Embossed M&D wax seal, scalloped personal card, filigree trim |
| **Ivory** | `#F8F5EB` | Vintage cotton invitation cards, Polaroid frames, typography on navy |

---

## Key Features

- **Interactive Opening Experience:** Personalized `M&D` loading animation followed by a clickable burnt orange envelope sealed with an embossed champagne `M&D` wax seal that unseals, unfolds its flap to reveal the floral liner, and raises the ivory wedding invitation card.
- **Vintage Scrapbook Hero & Stationery:** Overlapping rotated Polaroids with translucent washi tape, arched ivory invitation card crowned with a burnt orange satin ribbon bow, floral-lined burnt orange envelope, Save the Date keepsake, and bespoke watercolor rose arrangements.
- **Interactive Spinning Vinyl Music Player:** Click the vinyl record (`Click Me!`) to play/pause music with spinning animation, mute/volume controls, automatic pause when the browser tab becomes inactive, and admin audio upload support.
- **Live Wedding Countdown:** Real-time Days, Hours, Minutes, and Seconds targeting `May 11, 2027` (`Asia/Manila`) with configurable exact ceremony time.
- **Personalized Entourage & Champagne Personal Note:** Personalized `/invite/<code>` links displaying role-specific messages (all 12 wedding roles including Usher/Usherette, Best Man, Maid of Honor, Principal/Secondary Sponsors, Custom Roles, etc.) and the vintage scalloped champagne personal invitation note.
- **Secure Guest RSVP System:** Rate-limited full-name lookup + cryptographic invitation code verification, reserved seats & named companions display (no unauthorized attendees), individual toggle switches for **Joyfully Accept / Respectfully Decline**, independent **Accept / Decline Wedding Role** confirmation for entourage members, optional personal wishes, review screen, permanent PostgreSQL storage, and duplicate-submission protection (`RSVP Already Submitted`).
- **Secure Couple Admin Dashboard (`/admin`):**
  - Real-time KPI overview & audit activity logs.
  - Full guest & family group CRUD, role assignments, unique unguessable code generation, personalized link copy, **invitation preview**, **downloadable PNG/SVG QR codes**, RSVP reopen/reset, **CSV import**, and **CSV & Excel (`.xlsx`) export**.
  - Live editors for wedding dates/times/venues/TBA flags, RSVP deadlines, personal & entourage messages, wedding roles, dress code, love story, FAQs, section visibility, wedding events/program/maps, couple hero Polaroids & photo gallery (Supabase Storage), background music upload (Supabase Storage), and guest message moderation.

---

## 1. Local Installation

```bash
npm install
```

Copy the environment template:

```bash
cp .env.example .env
```

Start the development server:

```bash
npm run dev
```

Run automated tests and production build verification:

```bash
npm test
npm run build
```

---

## 2. Supabase Backend Setup (Required Manual Configuration)

No fake guest records or simulated backends exist in this repository. Follow these steps to connect your live Supabase backend:

### Step A — Create Your Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Once provisioned, open **Project Settings → API** and note:
   - **Project URL** → `NUXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NUXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role secret key** → `SUPABASE_SERVICE_ROLE_KEY` *(Server-only! Never commit or expose to the browser.)*

### Step B — Apply PostgreSQL Schema, RLS Policies, Storage Buckets & Defaults
Open the **Supabase SQL Editor** and run **either**:
- The single combined script: `supabase/schema_all.sql`  
**OR** run the individual migrations in order:
1. `supabase/migrations/001_initial_schema.sql` — 13 relational tables, constraints, indexes, and `updated_at` triggers.
2. `supabase/migrations/002_rls_policies.sql` — Strict Row Level Security policies locking all private guest/RSVP tables from direct anonymous queries.
3. `supabase/migrations/003_storage_buckets.sql` — `wedding-photos` (10 MB) and `wedding-audio` (25 MB) buckets with admin-only write policies.
4. `supabase/migrations/004_seed_defaults.sql` — Default Mark & Desiree settings (`May 11, 2027`, `Asia/Manila`, TBA venues), all 12 official wedding roles, and TBA ceremony/reception placeholders. *(Zero fake guests.)*

### Step C — Configure Environment Variables
Generate two strong 32-byte random secrets for initial admin onboarding and signed guest RSVP cookies:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Fill in `.env` (see `.env.example`):

```env
NUXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NUXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NUXT_PUBLIC_SITE_URL=http://localhost:3000
ADMIN_SETUP_SECRET=your-generated-setup-secret
RSVP_SESSION_SECRET=your-generated-rsvp-session-secret
```

### Step D — Create the Initial Administrator Account
1. Start the app (`npm run dev`) or deploy to Vercel.
2. Visit **`/admin/setup`**.
3. Enter your name, email, strong password (10+ characters), and your `ADMIN_SETUP_SECRET`.
4. Submit to create your primary **Super Admin** account in Supabase Auth + `admin_profiles`.
5. Once initialized, `/admin/setup` **automatically locks permanently**. You can add a second login (e.g., for both Mark and Desiree) from the **Overview** tab inside `/admin`.

---

## 3. Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in [Vercel](https://vercel.com/new) (Framework Preset: **Nuxt.js** — `vercel.json` is preconfigured).
3. In **Vercel Project Settings → Environment Variables**, add all 6 variables from `.env.example`:
   - `NUXT_PUBLIC_SUPABASE_URL`
   - `NUXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NUXT_PUBLIC_SITE_URL` *(set to your production URL, e.g., `https://markanddesiree.com`)*
   - `ADMIN_SETUP_SECRET`
   - `RSVP_SESSION_SECRET`
4. Click **Deploy**.
5. Visit `https://your-domain.com/admin/setup` to complete initial administrator onboarding (if not already done locally against the same Supabase project).
6. In **Admin → Events, Photos & Music**, upload Mark & Desiree's real engagement photos (replacing the temporary hero Polaroid placeholders) and your wedding audio track.

---

## 4. Security Architecture

- **Strict RLS:** Direct `anon` access to `guests`, `invitation_groups`, `invitations`, `rsvp_responses`, `role_assignments`, `admin_profiles`, and `activity_logs` is denied at the PostgreSQL layer.
- **Server-Only Service Key:** `SUPABASE_SERVICE_ROLE_KEY` exists solely inside Nuxt Nitro server runtimeConfig and is never bundled into client JavaScript.
- **Privacy-First Verification:** Full-name search confirms invitation existence without exposing companion names or reserved seat counts until verified with the unique cryptographic invitation code (`MD-XXXX-XXXX`), issuing an `HttpOnly` HMAC-signed session cookie.
- **Rate Limiting & Validation:** All lookup, verification, RSVP submission, login, and setup endpoints enforce sliding-window per-IP rate limiting and strict Zod schema validation.
- **Duplicate & Unauthorized Guest Protection:** RSVP submissions verify every `guestId` belongs strictly to the verified invitation group and atomically lock `invitations.status = 'submitted'` until reopened by an administrator.
