# Code Style: AfriVate Volunteer Frontend

Last updated: 24 December 2026

These rules describe how the code is written today. Follow them for new code. Do not rewrite working code just to match them.

## Language and framework

- JavaScript with React 18 and Create React App.
- React Router 6 with `BrowserRouter`.
- Tailwind utility classes for layout and colour.

## Project layout

```
src/
├── pages/                 route screens
├── components/            shared UI
│   ├── layout/            AppLayout and role wrappers
│   ├── auth/              guards, Google button, public navbar
│   └── common/            toast, modal, cropper
├── context/               UserContext
├── services/              api.js and wakeApi.js
├── utils/                 helpers and tests
└── App.js                 routes
```

## UI copy

- Brand casing is AfriVate.
- Screen copy uses Volunteer and Organisation.
- API role strings stay `pathfinder` and `enabler`.
- Code may still say Organization in API fields. Visible labels use Organisation.
- Fallbacks: “Name not recorded”, “Organisation not named”, “Role not recorded”, “Type not recorded”. Unknown-name initials are “—”.

## Layout

- Signed-in volunteer and organisation pages use `AppLayout` through `VolunteerLayout`, `OrganizationLayout`, or `SignedInLayout`.
- Do not add a second sidebar or a “Viewing as” switcher.
- Public pages keep the public navbar when nobody is signed in.

## Data and errors

- Call the API through `src/services/api.js`.
- Show `getApiErrorMessage(err)` to the user. Do not show stack traces.
- Do not invent seed data for empty lists.

## Uploads

- Show the size and type limit before the file picker.
- Profile photos go through `validateProfilePhoto` and `ProfilePhotoCropper`.
- Documents and CVs go through `validateMaxFileSize`.
- Organisation verification files use `organization.documents`, not `profile.credentials`.

## Tests

- Put unit tests next to the helper they cover, named `*.test.js`.
- Run `npm test` before opening a pull request.

## Comments

- Explain why, not what. Keep comments short.

## Commits and pull requests

- Commit messages: short, present tense, describe the change.
- One topic per pull request.
- Frontend pull requests target `dev`. Merge to `main` only when the owner asks.
