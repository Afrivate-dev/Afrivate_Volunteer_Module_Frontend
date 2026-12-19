# AfriVate Audit Fixes — Grok Build Handoff

**Date:** 9 Dec 2026  
**Purpose:** Feed this file to Grok Build / Cursor Agent and work the remaining audit items end-to-end.  
**Source audit:** live site review of `https://afrivate-volunteer-dev-branch.vercel.app` (8 Dec 2026).  
**Brand casing:** **AfriVate** (never "Afrivate" in user-facing copy).  
**Domain target:** **afrivate.africa** (afrivate.org expired 3 Dec 2026).

---

## Prompt to paste into Grok Build / Agent

```
Read docs/AFRIVATE_GROK_BUILD_HANDOFF.md (and docs/AFRIVATE_AUDIT_FIXES.md if present).
Work through remaining open items one section at a time, starting with P1 Domain move, then P1 hygiene/security, then P1 broken features, then P2, P3, then UI polish.
For each item: find the code, fix it, tick the checkbox in the audit file, open/update a PR.
Rules:
- Ask before deleting any page or route.
- Ask before changing backend settings / Render env / DNS.
- /road and /deep-pay-info were retired on 19 Dec 2026. /kyc stays.
- Keep brand casing AfriVate; domain target afrivate.africa.
- Frontend work targets branch `dev` of Afrivate_Volunteer_Module_Frontend; open PRs into `dev`.
- Backend work targets `main` of Afrivate-Backend; open PRs into `main`.
- Items marked [BACKEND] belong in the Django API, not the React app.
- Do not invent seed data beyond what already exists unless asked.
```

---

## Local repos (fresh clones)

| Role | Path | GitHub | Working branch |
|------|------|--------|----------------|
| Volunteer frontend | `C:\Users\DELL\Desktop\CODE\Afrivate\Afrivate_Volunteer_Module_Frontend` | https://github.com/Afrivate-dev/Afrivate_Volunteer_Module_Frontend | `dev` |
| Backend API | `C:\Users\DELL\Desktop\CODE\Afrivate\Afrivate_Backend` | https://github.com/afrivatedev/Afrivate-Backend | `main` |

Live frontend: https://afrivate-volunteer-dev-branch.vercel.app  
Live backend: https://afrivate-backend-0z4m.onrender.com  
Second Render API (same codebase): https://afrivate-backend.onrender.com  

Test accounts:  
- Freelancer: `afrivatehr+volunteertest@gmail.com`  
- Enabler: `afrivatehr+enablertest@gmail.com`

---

## Accounts / apps to connect (required for Grok Build to ship)

Connect these before asking the agent to deploy, merge, or change hosting:

| Account | Why needed | What the agent will do with it |
|---------|------------|--------------------------------|
| **GitHub** (`Afrivate-dev` / `afrivatedev`) | Push branches, open/merge PRs | Frontend PRs → `dev`; backend PRs → `main` |
| **Vercel** (project `afrivate-volunteer-dev-branch`) | Redeploy frontend after merges; set headers / env | Production redeploys; `vercel.json` security headers / noindex |
| **Render** (service `afrivate-backend-0z4m`) | Deploy backend; Shell for management commands; env | CORS / email sender env; deploys after backend merges |
| **Neon** (Postgres for Render) | Only if DB inspection or migrations need direct SQL | Prefer Render Shell + Django manage.py first |
| **Domain / DNS for afrivate.africa** (registrar + DNS host) | Point app/API/mail to new domain | Agent should **ask** before DNS changes; prepare records list |
| **Transactional email** (whatever sends from `info@afrivate.org` today — often SendGrid / Resend / SMTP on Render) | Move sender to `@afrivate.africa` | Update From address + display name after DNS/SPF/DKIM |

Optional / later (not blocking most P1–P3 code fixes):

| Account | Why |
|---------|-----|
| **Google Cloud / OAuth** | Google sign-in redirect URIs when domains change |
| **Figma** | Design reference only (auth flows; OTP UI shows 4 boxes — **live/backend use 6-digit OTP; keep 6**) |

**Not required for code fixes:** Slack, Notion, Gmail (unless debugging verification emails).

---

## Status snapshot (as of 9 Dec 2026)

### Done — P0 (core loop)

| Item | Status |
|------|--------|
| Enablers cannot post opportunity | Done — frontend PR #26 merged into `dev` |
| No opportunities in dev DB | Done — backend PR #72 (`729ea0a`); Render seeded (6 open opportunities) |
| "View Details" broken | Done — PR #26 |
| Logged-out browse gated to login | Done — list/details public; Apply/Save need login |
| Team Members data exposure | Done — mock removed (FE); org API scoping (BE PR #72) |
| `/road` + `/deep-pay-info` NIN/BVN | **Retired 19 Dec 2026** — routes and pages removed; `/kyc` stays |

Earlier auth work already live: frontend PR #24 / #25 (OTP/password-reset + Low fixes).  
HttpOnly cookie move (shared domains) remains deferred — see domain plan if present.

### Still open — work these next

Everything below is **unchecked** and is the Grok Build backlog.

---

## P1: Domain move → afrivate.africa

- [ ] Replace `https://afrivate.org` in canonical, Open Graph, Twitter card, JSON-LD, robots.txt `Sitemap:` and all sitemap URLs. Share image `https://afrivate.org/logo512.png` is 404 — point to a live asset on afrivate.africa / Vercel.
- [ ] Replace hard-coded `support@afrivate.org` and `contact@afrivate.org` (contact page, footer, etc.).
- [ ] **[BACKEND]** Add `https://afrivate.africa` and `https://www.afrivate.africa` to CORS allowed origins (today: Vercel dev + afrivate.org).
- [ ] **[BACKEND]** Verification emails: From `"AfriVate" <info@afrivate.africa>` (or approved mailbox); subject `Verify your AfriVate account` (not "Afrivate").
- [ ] **[BACKEND]** Verification greeting: stop using auto-generated username (e.g. `afrivatehrvolunteert_4199`); use neutral greeting until a real name exists.

**Needs:** GitHub + Render env for CORS/email; DNS/email provider before flipping live From-domain.

---

## P1: Dev branch hygiene and security (frontend / Vercel)

- [ ] Non-production: `noindex,nofollow` meta and/or `X-Robots-Tag: noindex` via `vercel.json`.
- [ ] Security headers in `vercel.json`: CSP, X-Frame-Options (or CSP frame-ancestors), X-Content-Type-Options: nosniff, Referrer-Policy, Permissions-Policy. (HSTS already OK.)
- [ ] Remove `Access-Control-Allow-Origin: *` from HTML responses.
- [ ] Don't inline Vercel system env vars (repo, project id, commit author) into the client bundle.
- [ ] Catch-all NotFound route (unknown URLs currently show app shell).
- [ ] Cookie banner: "Essential only" must not enable analytics.

**Needs:** GitHub + Vercel (redeploy after merge).

---

## P1: Broken features — freelancer / volunteer

- [ ] `/volunteer/achievements`: contradictory counts vs locked badges / 0 engagements; personal goal green check at "0 of 2" — compute from real data.
- [ ] `/pathf` overview "Your skills profile": "1 engagement" per skill while verified engagements = 0.
- [ ] `/profile` hangs on "Loading profile..." then redirects to `/pathfinder/profile-setup`; `/pathfinder/settings` blank ~4s.
- [ ] Settings "Edit profile" opens read-only `/profile` instead of edit form.
- [ ] My Applications empty state: "No all applications yet." → e.g. "No applications yet."
- [ ] Profile save: add success toast.
- [ ] Hero search: verify against seeded opportunities (e.g. "design").

---

## P1: Broken features — enabler

- [ ] `/enabler/profile` is a stub — build it or hide the nav link.
- [ ] Industry doesn't persist after PATCH `/api/profile/enablerprofile/` 200 — field name vs serializer. **[BACKEND + frontend]**
- [ ] Settings missing phone, website, country, address (wizard collects them).
- [ ] Avatar camera / "Upload new" don't open file chooser.
- [ ] **[BACKEND]** Support chat `POST /api/support/chat/sessions/` → 404; support feedback → 404.
- [ ] Engagement form validation: replace native `alert()` with inline errors for all required fields.
- [ ] Setup wizard: "Next" disabled with no hint; show missing fields; consider contact-person name.

---

## P2: Wrong or mock data

- [ ] Verification numbers are mock / inconsistent (Tier %, "Last reviewed 18 May 2025" on new accounts, Tier 1 ticks vs Action required).
- [ ] Dashboard stat deltas ("11.5% Up from yesterday") with 0 data — hide without data.
- [ ] Remove seeded support chat sample messages.
- [ ] Remove hard-coded goal date "31 December 2025", fallback engagement "Healthy Lagos 2025", placeholders "456 Creative Lane", "+1 (555)".
- [ ] Homepage Featured Opportunities: replace Paystack/Google/Oracle mock cards with real API volunteer listings.
- [ ] `/about` stats "10+ Happy Clients" / "1+ Reviews" — replace or remove placeholders.
- [ ] `/enabler/recommendations` copy assumes posting impossible — update now that posting works.

---

## P2: Role and navigation consistency

- [ ] Two freelancer UIs (`/pathfinder/*`, `/pathf` vs `/volunteer/*`) — pick one, redirect the other.
- [ ] `/support` shows Volunteer sidebar to enablers — role-aware layout.
- [ ] `/enabler/attestations` silently redirects to `/enabler/credentials`.
- [ ] "Volunteer" nav → should not dump to `/available-opportunities` if Volunteer area is the destination.
- [ ] Unify layouts: purple-sidebar vs old top-bar pages (Settings, Recommendations, Bookmarks, Upgrade).
- [ ] Standardise terminology: Volunteer + Enabler (drop mixed Pathfinder/Freelancer/Employer in UI).
- [ ] Homepage "How It Works" mockup: "Gmail" / "AS EMPLOYER" → "Google" / "As ENABLER".
- [ ] Header "Pathfinder" / avatar "P"/"A" while loading → skeleton.
- [ ] Team Members header "Organization" while loading.
- [ ] "Join Us" opens WhatsApp — confirm intended (ask before changing).

---

## P2: Performance

- [ ] Code-split routes with `React.lazy` (enabler / pathfinder / volunteer areas). Main bundle ~920 KB.
- [ ] Compress images to WebP/AVIF (≤ ~200 KB): forgot-password / login / signup heroes, africa network (~1–1.5 MB each).
- [ ] **[BACKEND]** Sign-up "Processing..." 10–15s — send verification email async (Render cold start).
- [ ] Verification Center + Notifications slow; unread bell with empty list.

---

## P3: Copy and brand

- [ ] Global user-facing "Afrivate" → **AfriVate** (keep URLs/handles). ~43 occurrences in bundle.
- [ ] Settings placeholder "Afrivate Global Solutions" → fix casing or neutral text.
- [ ] Typos: "real different" → "real difference"; "Your concerns has been submitted Successfully" → "Your concern has been submitted successfully"; "Never pay a premise" → "premium"; "Setup your Profile" → "Set up your profile"; "programs offerings mentorships" → add commas.
- [ ] One shared footer copyright string.
- [ ] Rewrite "What Sets Us Apart" for a volunteer platform (not generic agency copy); match icons to headings.
- [ ] Pick organisation vs organization spelling and stick to it.
- [ ] Nav/footer title case consistency ("Contact us" vs "Contact Us").
- [ ] Address: "Olusegun Obasanjo Way"; phone `+234 806 644 6777`.
- [ ] Profile duplicate "ABOUT" heading.
- [ ] Clarify or remove "Legacy Authentication / Set integration password".
- [ ] Delete Account: confirmation step.
- [ ] Support page title truncation.
- [ ] Theme colour: HTML `#6A00B1` vs manifest `#7C3AED` — pick one.
- [ ] Two Instagram + two X handles in code — keep correct ones (`x.com/Afrivate_tech` was 404 to bots; verify in browser).

---

## UI polish

- [ ] Hero CTAs use serif — apply brand font (Poppins / project font).
- [ ] "How It Works" cards overlap / hide phone mockup text.
- [ ] Sticky nav covers headings; cookie banner covers hero on load.
- [ ] Team Members modal: role dropdown text truncated.

---

## Suggested work order for Grok Build

1. **P1 Domain (frontend strings + assets)** — PR into `dev`.  
2. **P1 Domain (backend CORS + email copy)** — PR into `main`; update Render env after merge (**ask before DNS**).  
3. **P1 Hygiene / security / 404 / cookie consent** — PR into `dev` + Vercel redeploy.  
4. **P1 Freelancer broken features** — PR into `dev`.  
5. **P1 Enabler broken features** (+ support 404 backend) — FE + BE PRs.  
6. **P2 mock data + nav consistency** — PR into `dev`.  
7. **P2 performance** (lazy + images; async email BE).  
8. **P3 copy/brand + UI polish**.

Open one PR per section (or per FE/BE pair). Tick checkboxes in `docs/AFRIVATE_AUDIT_FIXES.md` as items land.

---

## Hard rules (do not skip)

1. Ask before deleting routes/pages. `/road` and `/deep-pay-info` are already retired; keep `/kyc`.  
2. Ask before changing Render env, DNS, or email provider settings.  
3. Domain target is **afrivate.africa**, not afrivate.org.  
4. Brand casing is **AfriVate**.  
5. OTP is **6 digits** live/backend (Figma may show 4 — ignore).  
6. Do not force-push `main` / `dev` unless explicitly asked.

---

## Quick verify after fixes

```bash
# Frontend
cd C:\Users\DELL\Desktop\CODE\Afrivate\Afrivate_Volunteer_Module_Frontend
git checkout dev
git pull
npm install
npm run build

# Backend
cd C:\Users\DELL\Desktop\CODE\Afrivate\Afrivate_Backend
git checkout main
git pull
# run tests relevant to changed apps
```

Live smoke:  
- Logged-out: browse opportunities + open details.  
- Enabler: create opportunity, Team Members shows only own org.  
- Freelancer: apply / bookmarks need login.  
- After domain PR: no remaining `afrivate.org` in HTML head / sitemap (except historical redirects if intentional).
