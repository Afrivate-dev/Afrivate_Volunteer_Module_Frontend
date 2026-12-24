# Architecture: AfriVate Volunteer Frontend

Last updated: 24 December 2026

This app is the public site and signed-in workspace for AfriVate volunteers and organisations.

## Stack

| Part | Technology |
|---|---|
| Language | JavaScript |
| UI | React 18 with Create React App (`react-scripts` 5) |
| Routing | React Router 6 `BrowserRouter` |
| Styling | Tailwind CSS, plus self-hosted Inter, Poppins and Montserrat via `@fontsource` |
| Auth client | JWT access and refresh tokens from the Django API |
| Hosting | Vercel. `vercel.json` rewrites every path to `index.html`. |
| API | Django REST API on Render |

## Who uses it

| Person | API role | Home |
|---|---|---|
| Volunteer | `pathfinder` | `/volunteer/dashboard` |
| Organisation | `enabler` | `/enabler/dashboard` |

Screen copy says Volunteer and Organisation. Code and API fields keep `pathfinder` and `enabler`.

## Request flow

```
Browser (Vercel)
   │  JSON over HTTPS, Authorization: Bearer <access token>
   ▼
Django API on Render
   https://afrivate-backend-0z4m.onrender.com
```

`src/services/api.js` is the only HTTP client. The base URL comes from `REACT_APP_API_BASE_URL`, and falls back to the 0z4m Render host.

The free API sleeps after idle time. `src/services/wakeApi.js` pings `/api/health/` when the site opens, every 10 minutes while the tab is visible, and when the tab becomes visible again.

## Signed-in layout

`AppLayout` is the shared purple sidebar. `VolunteerLayout` and `OrganizationLayout` are thin wrappers around it. The chrome is the same on every signed-in page. The menu items change with the signed-in role.

Public pages keep the public navbar when nobody is signed in. `SignedInLayout` chooses that public chrome or the role sidebar.

## Main folders

| Path | What it does |
|---|---|
| `src/pages/` | Route screens for public, volunteer, and organisation flows |
| `src/components/layout/` | Shared sidebar and signed-in chrome |
| `src/components/auth/` | Login guards, Google button, public navbar |
| `src/context/UserContext.js` | Loads the signed-in profile and completeness |
| `src/services/api.js` | API calls, token storage, error messages |
| `src/utils/` | Profile completeness, photo crop checks, document size checks |

## Authentication flow

1. Sign up creates an account and emails a 6-digit OTP.
2. After OTP, unfinished volunteer profiles go to `/pathfinder/profile-setup` in edit mode. Unfinished organisation profiles go to `/enabler/profile-setup`.
3. Login returns an access token and a refresh token. Remember me stores them in `localStorage` and asks for a 30-day refresh. Unchecked sign-in uses `sessionStorage` and a 6-hour refresh. Google sign-in uses the same Remember me choice.
4. A new Google account still needs a date of birth and must be 18 or older. An existing Google email signs in even if those signup fields are empty.
5. Token keys are `afrivate_access`, `afrivate_refresh`, and `afrivate_role`.
6. `RequireAuth` waits for the profile load. If the profile is incomplete, it sends the person to setup, except on the setup and support paths listed in `src/utils/profileComplete.js`.

Tokens stay in browser storage while the site and the API are on different hosts. A cookie set by the API would be a third-party cookie on the Vercel site.

## Environment variables

Names only. Values live in Vercel or a local `.env`, never in the repo.

| Variable | Purpose |
|---|---|
| `REACT_APP_API_BASE_URL` | API host. Defaults to the 0z4m Render URL. |
| `REACT_APP_API_PREFIX` | API path prefix. Default `/api`. |
| `REACT_APP_GOOGLE_CLIENT_ID` | Google sign-in client ID. |

## Hosting

- **Live site:** `https://afrivate.africa`, served from Vercel `main`.
- **Dev preview:** `https://afrivate-volunteer-dev-branch.vercel.app`.
- **API:** `https://afrivate-backend-0z4m.onrender.com`.

## Where to look next

- `docs/INDEX.md`: route map and older notes
- `SECURITY.md`: security rules for this frontend
- `CODE_STYLE.md`: coding rules
- `AGENTS.md`: contributor instructions
