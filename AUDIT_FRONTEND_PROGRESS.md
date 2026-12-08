# Frontend audit progress (P1–P3 / UI polish)

Branch: `fix/audit-p1-p3-frontend` (from `dev` after PR #26).

## Fixed in this PR
- Domain: afrivate.org → afrivate.africa (index/OG/Twitter/JSON-LD/robots/sitemap/emails)
- Non-prod noindex (index.html script + vercel host header)
- vercel.json security headers (CSP, XFO, nosniff, Referrer-Policy, Permissions-Policy); Google Fonts removed from CSP
- Cookie Essential-only no longer forces analytics
- Self-hosted fonts via `@fontsource` (Inter/Poppins/Montserrat); removed Google Fonts CDN
- Theme color aligned to #8D4087
- NotFound already present (kept)
- Freelancer: achievements counts, skills profile counts, applications empty copy, edit profile link + toast, delete confirm typing
- Enabler: real org profile page, settings contact fields + industry localStorage fallback + photo label, engagement inline errors, setup missing-field hints
- Settings + Recommendations moved onto OrganizationLayout
- Support role casing + empty chat seed; Support page title
- Dashboard fake % deltas removed; verification date fallback; checklist evidence from documents only
- Nav: /pathf,/dashf → /volunteer/dashboard; attestations → credentials; Volunteer link → /volunteer/home; navbar skeleton
- App.js React.lazy route code-splitting
- Auth/landing hero images converted to WebP
- Copy/brand/typos/What Sets Us Apart/hero Poppins CTAs/About stats/phone formatting/site constants/social handles
- Modal requireTypedConfirm for account delete
- How It Works layout no longer covers phone; hero padding for sticky nav + cookie banner
- Team Members role select padding; notification unread dot removed when empty

## Blocked / partial / backend
- [BACKEND] CORS afrivate.africa, verification email sender/greeting
- [BACKEND] Industry field on enabler serializer (frontend sends + localStorage fallback)
- [BACKEND] Support chat/feedback 404 endpoints
- [BACKEND] Sign-up cold start / async email
- Hero search needs seed data [BACKEND]
- How It Works PNG still shows Gmail/EMPLOYER (raster asset; needs new design asset)
- Unused `login-man-new.png` left in Assets (not imported)
- /road and /deep-pay-info kept by decision
