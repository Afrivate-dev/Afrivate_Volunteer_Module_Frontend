# AfriVate Volunteer Platform: Audit Fix List (dev branch, 8 Dec 2026)

> **How to use in Cursor:** this file lives in `docs/`. Open Agent chat and say:
> "Read docs/AFRIVATE_AUDIT_FIXES.md. Work through it one section at a time, starting with P0. For each item, find the relevant code, fix it, and tick the checkbox. Ask me before deleting any page or route, and before changing backend settings."
> Items marked [BACKEND] live in the Django API (afrivate-backend-0z4m.onrender.com), not this frontend repo.

Audited: https://afrivate-volunteer-dev-branch.vercel.app
Test accounts: afrivatehr+volunteertest@gmail.com (freelancer), afrivatehr+enablertest@gmail.com (enabler).

---

## P0: Blockers (the core loop doesn't work)

- [x] **Enablers cannot post an opportunity.** "Post an opportunity", `/create-opportunity` and `/enabler/opportunities-posted` all land on the Volunteer Engagements page ("Create volunteer engagement" modal). Restore a real create-opportunity form and route, and make `/enabler/opportunities-posted` list posted opportunities. *(frontend: restored CreateOpportunity form; OpportunitiesPosted lists `opportunities.mine()`)*
- [x] **No opportunities exist in the dev DB.** `/api/opportunities/` returns `[]`. Add seed or fixture data so details, apply, bookmark and search can be tested. [BACKEND] *(done 8 Dec 2026: PR #72 merged `729ea0a`; Render seed ran — live API returns 6 open opportunities; temporary startCommand seed removed after success)*
- [x] **"View Details" is broken.** On homepage cards it goes to `/volunteer-details`, which bounces back to `/`. Link it to a real details route with the opportunity id, and make the route render that opportunity. *(frontend: featured cards load from API; details use `?id=`)*
- [x] **Logged-out users can't browse opportunities.** The "Volunteering" nav, "See All Opportunities" and "Explore Opportunities" all go to `/opportunity`, then `/available-opportunities`, then `/login`. Decide whether listings are public. If they are, make the list and details routes public and only gate "Apply". *(frontend: list/details public; Apply/Save require login)*
- [x] **Possible data exposure: Team Members directory.** `/enabler/team-members` (Directory tab) shows a brand-new enabler 11 "Student" users with real-looking names and emails ("Harriett Payee" appears twice). Scope the directory to the enabler's own organisation, and confirm the API doesn't return other users. [BACKEND + frontend] *(frontend: removed mock student padding; backend: list query scoped to member-checked org + regression tests on `fix/p0-seed-and-org-scoping`)*
- [~] **`/road` collects NIN and BVN on a public page.** It's a leftover from the freelance and DeepPay product ("Your Personalized RoadMap": NIN, BVN, proof of address, escrow copy). **Decision 8 Dec 2026: keep `/road` and `/deep-pay-info` for now** (do not delete). Revisit later if DeepPay is fully retired.

## P1: Domain move (afrivate.org expired 3 Dec 2026, moving to afrivate.africa)

- [x] Replace `https://afrivate.org` in the canonical tag, Open Graph, Twitter card, JSON-LD, the robots.txt `Sitemap:` line and all 7 sitemap URLs. The current share image `https://afrivate.org/logo512.png` returns 404.
- [x] Replace the hard-coded `support@afrivate.org` and `contact@afrivate.org` (contact page, footer, etc.).
- [x] [BACKEND] Add `https://afrivate.africa` (and `https://www.afrivate.africa`) to the CORS allowed origins. Right now only the Vercel dev origin and afrivate.org are allowed. *(code + CSRF; afrivate.org kept until cutover. Not deployed.)*
- [x] [BACKEND] Verification emails are sent from `"Afrivate Tech" <info@afrivate.org>`. Move the sender to the new domain, fix the display name to "AfriVate", and change the subject from "Verify your Afrivate Account" to "Verify your AfriVate account". *(Display name is AfriVate and subjects are updated. The mailbox is still `DEFAULT_FROM_EMAIL`. Set Render to `AfriVate <info@afrivate.africa>` only after SPF, DKIM and DMARC.)*
- [x] [BACKEND] The verification email greets people with the auto-generated username (e.g. "Dear afrivatehrvolunteert_4199"). Use a neutral greeting until a name exists.

## P1: Dev branch hygiene and security

- [x] The dev branch is indexable (`robots` meta is "index, follow" and robots.txt allows all). On non-production deploys, add `<meta name="robots" content="noindex,nofollow">` and/or an `X-Robots-Tag: noindex` header via `vercel.json`.
- [x] Add security headers in `vercel.json`: Content-Security-Policy, X-Frame-Options (or CSP frame-ancestors), X-Content-Type-Options: nosniff, Referrer-Policy and Permissions-Policy. HSTS is already good.
- [x] Remove `Access-Control-Allow-Origin: *` from HTML responses. *(Not set in this repo. If the live response still sends it, remove that header in the Vercel project settings.)*
- [x] Don't inline Vercel system env vars (repo, project id, commit author) into the client bundle.
- [x] Unknown routes return the app shell with no 404 page. Add a catch-all NotFound route. *(Catch-all was already present; it still renders NotFound.)*
- [x] Cookie banner: "Essential only" still turns analytics on. Fix the consent logic.

## P1: Broken features (freelancer)

- [x] `/volunteer/achievements` contradicts itself: "3 Achievements Earned" and "2 of 3 Qualifying Engagements Complete" while every badge is Locked and the user has 0 engagements. The personal goal card shows a green check at "0 of 2". Compute everything from real data.
- [x] `/pathf` overview, "Your skills profile", shows "1 engagement" per skill while verified engagements is 0.
- [x] `/profile` sits on "Loading profile..." for 5+ seconds, then redirects to `/pathfinder/profile-setup`. `/pathfinder/settings` renders blank for about 4 seconds.
- [x] Settings "Edit profile" opens the read-only `/profile` view instead of the edit form.
- [x] The My Applications empty state reads "No all applications yet." because the filter name is injected into the text. Fix the string, e.g. "No applications yet."
- [x] Profile save shows no success toast.
- [x] Hero search: confirm it works once seed data exists ("design" currently returns "No matching opportunities found"). *(Search now matches title, organization, description, type and location, and passes the query into the listings page.)*

## P1: Broken features (enabler)

- [x] `/enabler/profile` ("Organizational Profile") is a stub: "This prototype focuses on the core verification and credentialing journeys." Build the page or hide the link.
- [x] Industry doesn't save in `/enabler/settings`. The PATCH `/api/profile/enablerprofile/` returns 200, but it's back to "Select industry" after a reload. Check the field name in the payload versus the serializer. [BACKEND + frontend] *(New `industry` and `contact_name` fields plus migration `profiles/0012`. Apply the migration on deploy.)*
- [x] Settings has no phone, website, country or address fields, though the setup wizard collects them. Add them so they're editable.
- [x] The avatar camera button and "Upload new" in Settings don't open a file chooser.
- [x] [BACKEND] Support chat: `POST /api/support/chat/sessions/` returns 404. Support feedback also returns 404. *(New `support` app. Not deployed.)*
- [x] Engagement form validation uses a native `alert()` that names only 2 of the 4 required fields. Switch to inline field errors.
- [x] Setup wizard: "Next" stays disabled with no hint why. Show which field is missing. Consider adding a contact-person name field.

## P2: Wrong or mock data

- [x] Verification numbers are mock. The dashboard says Tier 2 "Community-Referenced", 72%, "4 of 6". The Verification Center says Tier 2, 33%, "2 of 6". "Last reviewed 18 May 2025" shows on a new account. "Organization profile completed" is marked Action required right after completion, and all Tier 1 items show green ticks.
- [x] Dashboard stat cards show 0 with "11.5% Up from yesterday" style deltas. Hide deltas without data.
- [x] Remove the seeded support chat ("Good morning, i will like to change the color of the logo to blue" / "Okay... we will change it.").
- [x] Remove the hard-coded default goal date "31 December 2025", the fallback engagement "Healthy Lagos 2025", and placeholders "456 Creative Lane" and "+1 (555)".
- [x] Homepage Featured Opportunities show Paystack, Google and Oracle as "Full-time" and "Internship". Replace them with real volunteer listings from the API. *(Cards already load from the opportunities API. Stock photos are only the fallback when a listing has no image.)*
- [x] `/about` stats "10+ Happy Clients" and "1+ Reviews" look like placeholders.
- [x] `/enabler/recommendations` says "Post more opportunities to get better recommendations!" even though posting is impossible.

## P2: Role and navigation consistency

- [x] There are two freelancer UIs, Pathfinder (`/pathfinder/*`, `/pathf`) and Volunteer (`/volunteer/*`), with different sidebars and duplicate routes. Pick one and redirect the other. *(`/pathf`, `/dashf`, `/dash-freelance` and the role dashboard redirect to `/volunteer/dashboard`. Older `/pathfinder/*` pages are still reachable.)*
- [x] `/support` shows the Volunteer sidebar and "VIEWING AS Volunteer" to an enabler. Use the role-aware layout.
- [x] `/enabler/attestations` silently redirects to `/enabler/credentials`.
- [x] The "Volunteer" nav link goes to `/available-opportunities`, not the Volunteer area.
- [x] Two visual designs are mixed. The new purple-sidebar layout covers Dashboard, Verification, Engagements, Credentials and Team. The old top-bar layout covers Settings, Recommendations, Bookmarks and Upgrade. Move the old pages to the new layout.
- [x] Terminology is mixed across Enabler, Pathfinder, Freelancer, Employer and Volunteer. Standardise on Volunteer and Enabler (or whatever is final). *(User-facing volunteer and enabler screens now say Volunteer and Enabler. Account roles in the API stay `pathfinder`. DeepPay still uses Freelancer and Employer because that page describes the old escrow product.)*
- [x] The homepage "How It Works" mockup says "Sign up with Gmail" and "AS EMPLOYER". The real page says "Sign up with Google" and "As ENABLER". Update the mockup.
- [x] Header shows "Pathfinder", and the avatar letter is "P" or "A" until the profile loads. Show a skeleton instead.
- [x] Team Members header shows "Organization" while loading.
- [x] "Join Us" opens a WhatsApp group invite, not sign-up. Confirm that's intended. *(Join Us now opens the sign-up page.)*

## P2: Performance

- [x] The main JS bundle is 920 KB (about 220 KB brotli), with one tiny lazy chunk. Code-split routes with `React.lazy` (enabler, pathfinder and volunteer areas at minimum).
- [x] Compress images (convert to WebP/AVIF, at most about 200 KB each): forgot-password hero 1.47 MB, login hero 1.32 MB, "login man new" 1.32 MB (a duplicate of the login hero), signup hero 1.24 MB, africa network 1.01 MB.
- [x] Sign-up "Processing..." takes 10 to 15 seconds (likely a Render cold start plus email send). Consider sending the email async. [BACKEND] *(Signup, resend, welcome and password-reset mail are queued after the database commit. A cold Render start can still delay the first request.)*
- [x] The Verification Center and Notifications ("Loading updates...") are slow. The bell shows an unread dot with no notifications. *(Verification loads the organization, profile, documents, and representatives in parallel. The bell asks for an unread count, and the notifications list returns the latest 30. A cold Render start can still delay the first request.)*

## P3: Copy and brand

- [x] "Afrivate" (lowercase v) appears 43 times in the bundle, including 14 logo `alt` texts, the footer, the `/about` first sentence, the `/privacy` body ("Afrivate Technologies Limited") and the `/contact` footer "© Afrivate 2026". Global replace with **AfriVate** (keep URLs and handles as they are).
- [x] Settings company-name placeholder "Afrivate Global Solutions": fix the casing or use a neutral placeholder.
- [x] Typos:
  - "real different" should be "real difference"
  - "Your concerns has been submitted Successfully" should be "Your concern has been submitted successfully"
  - "Never pay a premise" should probably be "premium"
  - "Setup your Profile" should be "Set up your profile"
  - "programs offerings mentorships" is missing commas
- [x] Footer copyright differs between pages ("© 2026 AfriVate. All rights reserved." vs "© AfriVate 2026 — Elevating Life in Africa"). Make it one shared footer. *(Visible line is now "© 2026 AfriVate. All rights reserved.")*
- [x] The "What Sets Us Apart" section is generic agency copy ("help your business thrive", "unparalleled expertise", "custom solutions"), and the icons don't match the headings. Rewrite it for a volunteer platform.
- [x] Mixed spelling: "organisations" vs "organization". Pick one. *(User-facing copy uses organization.)*
- [x] Nav says "Contact us / About us" but the footer says "Contact Us / About Us".
- [x] Address: "Olusegun Obasanjo way" should be "Way". Format the phone number "+234 806 644 6777".
- [x] Profile page has a duplicate "ABOUT" heading.
- [x] Settings "Legacy Authentication / Set integration password": clarify or remove.
- [x] Delete Account: add a confirmation step. *(Both settings pages already confirm in a modal.)*
- [x] Support page title "AfriVate - Volunteer Your Ski..." is truncated.
- [x] Theme colour mismatch: #6A00B1 in the HTML vs #7C3AED in the manifest.
- [x] There are two different Instagram handles and two X handles in the code. Keep the right ones (`x.com/Afrivate_tech` returned 404 to a bot; check it in a browser). *(Kept https://x.com/Afrivate_/ and https://www.instagram.com/afrivate_/.)*

## UI polish

- [x] Hero buttons ("Get started", "Explore Opportunities") render in a serif font. Apply the brand font (Poppins).
- [x] The "How It Works" step cards overlap and hide the phone mockup text.
- [x] The sticky nav pill covers section headings, and the cookie banner covers the hero on load.
- [x] Team Members modal: the role dropdown text is truncated.
