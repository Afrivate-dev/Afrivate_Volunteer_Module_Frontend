# AGENTS.md: AfriVate Volunteer Frontend

Instructions for AI coding agents and new contributors. Read this first, then `ARCHITECTURE.md`, `SECURITY.md` and `CODE_STYLE.md`.

## Ground rules

1. **Preserve working features and content.** Do not delete or rewrite code or docs unless the owner asks.
2. **Audits are report-only.** When asked for a security or launch check, report findings first. Change code only after the owner approves.
3. **Never touch secrets.** Do not open, print, copy or commit `.env` files or any key, token or password. Do not paste credentials into chat or tickets.
4. **Explain trade-offs in plain words.** When a fix has a cost, say what it is.
5. **Ask before big changes.** Changes to auth, token storage, routing, or the API base URL need owner approval.

## Setup

```bash
git clone <repo-url>
cd Afrivate_Volunteer_Module_Frontend
npm install
```

Copy `.env.example` to `.env` if you need a local override. Never commit `.env`.

The intended production API is `https://afrivate-backend-0z4m.onrender.com`. Do not point the app at `https://afrivate-backend.onrender.com`.

## Commands

```bash
npm start          # local site on http://localhost:3000
npm test           # Jest tests
npm run build      # production build through scripts/build.js
```

## Git workflow

- Frontend pull requests go into `dev` of `Afrivate-dev/Afrivate_Volunteer_Module_Frontend`.
- Merge to `main` only when the owner asks. A merge to `main` creates the Vercel production deploy that `afrivate.africa` serves.
- Never push to `main` directly. Never force-push `main` or `dev`.
- Do not commit `.env`, `.imagekit-stage/`, or untracked handoff notes.

## Definition of done

- `npm test` passes for the files you changed.
- Signed-in volunteer and organisation pages use the shared purple sidebar in `src/components/layout/AppLayout.js`.
- UI copy uses Volunteer and Organisation. The API role strings stay `pathfinder` and `enabler`.
- New uploads state the size limit before the file picker, and reject oversized files in the browser.
- Private pages stay behind `RequireAuth`. Incomplete profiles go to setup.

## Files to be careful with

| File | Why |
|---|---|
| `src/services/api.js` | Token storage, API host, and error handling. |
| `src/App.js` | Routes and auth wrapping. |
| `src/components/layout/AppLayout.js` | Shared signed-in sidebar. |
| `vercel.json` | SPA rewrites, CSP, and security headers. |
| `.env`, `.env.example` | Secrets. `.env.example` must never contain real passwords. |
