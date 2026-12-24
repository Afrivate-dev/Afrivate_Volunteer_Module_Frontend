# Security Policy: AfriVate Volunteer Frontend

Last updated: 24 December 2026

## Reporting a vulnerability

Do not open a public GitHub issue for a security problem.

Email: **support@afrivate.africa**

Include:
- The page or file affected
- Steps to reproduce
- What an attacker could see or change

Only share real account data in a report if it is your own test account.

## How the frontend protects users (current design)

**Login and tokens**
- Login uses JWT from the Django API.
- Tokens stay in `localStorage` when Remember me is checked, otherwise in `sessionStorage`.
- Token keys: `afrivate_access`, `afrivate_refresh`, `afrivate_role`.
- Access tokens last 1 hour. Refresh tokens last 6 hours, or 30 days when Remember me is checked.
- HttpOnly cookies cannot be used while the site and the API are on different hosts. Switch to HttpOnly cookies when both sit on `afrivate.africa`.
- Logout clears the stored tokens and asks the API to blacklist the refresh token.

**Codes and links**
- Email verification OTP: 6 digits, valid 10 minutes.
- Password reset: code expires after 15 minutes and is single use.
- Passwordless sign-in: a 6-digit email code, valid 10 minutes, single use. The code is typed in; it is not placed in a URL.
- If magic links are added later, they must expire in about 30 minutes and work once.

**Access control**
- Signed-in routes go through `RequireAuth`.
- A volunteer cannot open organisation-only pages, and an organisation cannot open volunteer-only pages.
- Incomplete profiles are sent to setup before the rest of the workspace.
- The browser never treats a hidden button as security. The API must still check ownership and return 403.

**Uploads**
- Profile photos: JPEG, PNG or WEBP, max 5 MB. The limit is shown before the picker. A circular crop runs before upload.
- Profile documents and CVs: max 10 MB. The limit is shown before the picker.
- Organisation verification files go to organisation documents, not volunteer credentials.
- Private document links from the API are short-lived signed URLs.

**Browser protections**
- `vercel.json` sets CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Referrer-Policy, and Permissions-Policy.
- CSP `connect-src` allows the AfriVate API hosts, Google sign-in, analytics, and Cloudinary.
- Fonts are self-hosted. The site does not load Google Fonts from Google's servers.
- Analytics loads only after cookie consent.

**Secrets**
- Keys and tokens live only in environment variables.
- `.env` is git-ignored. `.env.example` lists names with no real passwords.
- Never commit a real value. If one is committed, rotate it first, then remove it from git history.

**Privacy**
- Cookie banner: analytics stays off until the person opts in.
- Signup asks for date of birth. Accounts must be 18 or older.
- Privacy policy and terms are public pages.
- Users can download their account data and delete their account from Settings.

## Rules for every change

- New signed-in page: wrap it in `RequireAuth` and the shared sidebar.
- New upload: show the size limit first, reject oversized files, and send organisation papers to organisation documents.
- New secret: add the name to `.env.example` with no value.
- Do not put tokens, OTPs, or private document URLs in logs or chat.

## Known gaps

- Tokens remain in browser storage until the site and API share `afrivate.africa`.
- Team-member registration currently records the signed-in account as a representative. There is no email-invite API yet.

## Dependencies

- Versions are listed in `package.json`.
- Do not run `npm audit fix` unless the owner asks. Review advisories before a release.
