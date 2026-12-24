# AfriVate documentation

This is the current map of the volunteer frontend. Older copies of the same map (`WEBSITE_INDEX.md`, `WEBSITE_COMPLETE_INDEX.md`, `WEBSITE_INDEX_AND_API_DOCS.md`, `MASTER_INDEX.md`, `BACKEND_INDEX.md`, and `API_DOCS_LINE_INDEX.md`) were merged here and removed. They described a HashRouter app and a Railway API host. Neither is current.

## What is live

| Piece | Where |
|---|---|
| Public site | https://afrivate-volunteer-dev-branch.vercel.app |
| API | https://afrivate-backend-0z4m.onrender.com |
| API prefix | `/api` |
| Router | React Router `BrowserRouter` (paths such as `/login`, not `/#/login`) |
| Brand | AfriVate |
| Domain target | `afrivate.africa` (DNS is not serving the site yet) |

Set `REACT_APP_API_BASE_URL` to the API host above. The frontend falls back to that host when the variable is missing.

The free API sleeps after idle time. The site pings `/api/health/` when it opens, and again every 10 minutes while the tab is visible, so signup and login are less likely to wait for Render to start the server.

## Who uses it

The API role string is `pathfinder`. The screen copy says Volunteer.

| Person | Signs in as | Home |
|---|---|---|
| Volunteer | `pathfinder` | `/volunteer/dashboard` |
| Organisation | `enabler` | `/enabler/dashboard` |

Login tokens stay in `localStorage` when Remember me is checked, otherwise in `sessionStorage`, under `afrivate_access`, `afrivate_refresh`, and `afrivate_role`. Remember me also asks the API for a 30-day refresh token.

## Routes that matter

Public: `/`, `/available-opportunities`, `/volunteer-details`, `/about`, `/contact`, `/support`, `/privacy`, `/terms`, `/login`, `/signup`.

Volunteer: `/volunteer/home`, `/volunteer/dashboard`, `/volunteer/engagements`, `/volunteer/credentials`, `/volunteer/achievements`, `/volunteer/skills-portfolio`, `/apply/:opportunityId`, `/my-applications`, `/bookmarks`, `/profile`.

Organisation: `/enabler/dashboard`, `/create-opportunity`, `/enabler/opportunities-posted`, `/enabler/opportunity/:id`, `/enabler/engagement/:id`, `/enabler/applicants/:id`, `/enabler/recommendations`, `/enabler/pathfinder/:id`, `/enabler/settings`.

`/opportunity` redirects to `/available-opportunities`. `/pathf` redirects to `/volunteer/dashboard`.

The full route list is in `src/App.js`.

## Other documents

- [FRONTEND_CHANGES.md](FRONTEND_CHANGES.md) — routes, API client, and page guide. Treat the API host in this index as newer than any Railway URL left in older sections.
- [DOCUMENTATION.md](DOCUMENTATION.md) — plain-language tour of the site.
- [API_OPPORTUNITIES_APPLICATIONS.md](API_OPPORTUNITIES_APPLICATIONS.md) — opportunities and applications.
- [AFRIVATE_AUDIT_FIXES.md](AFRIVATE_AUDIT_FIXES.md) — audit checklist and what was already fixed.
- [SECURITY_AUDIT_REPORT.md](SECURITY_AUDIT_REPORT.md) — earlier security notes. Some findings are already fixed in code.
