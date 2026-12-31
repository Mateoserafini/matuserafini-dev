# matuserafini.com

Personal portfolio of Mateo Serafini, Full-Stack Developer | Product Engineer from Córdoba, Argentina.
Spanish at `/`, English at `/en/`, with a voxel diorama of Mateo's desk built in Three.js.

## Stack

- [Astro](https://astro.build) with static pages and one server endpoint (`/api/contact`)
- Three.js for the voxel scene (`src/scene/`)
- [Resend](https://resend.com) for the contact form
- Deployed on Vercel

## Development

```sh
pnpm install
pnpm dev        # http://localhost:4321
pnpm test       # unit tests (Vitest)
pnpm build      # production build
```

E2E (`pnpm test:e2e`) runs on Edge by default; set `PW_CHANNEL=chromium` for the bundled browser (or any other Playwright channel).

## Environment variables

The contact form needs three server-only variables. In production set them in
Vercel (Project Settings > Environment Variables); locally put them in a `.env` file,
which is git-ignored.

| Variable | Value |
| --- | --- |
| `RESEND_API_KEY` | API key from https://resend.com/api-keys (starts with `re_`). Never commit it. |
| `CONTACT_TO_EMAIL` | Inbox that receives the messages, e.g. `matuserafini@gmail.com`. |
| `CONTACT_FROM_EMAIL` | Sender, e.g. `Portafolio <contacto@matuserafini.com>`. The domain must be verified in Resend; `onboarding@resend.dev` works for testing but only delivers to the Resend account owner. |

Without them the endpoint answers `503 not_configured` and the form suggests writing by email.

## Updating the CV

The CV PDFs are never committed (`CVs/` is git-ignored). They are served by
`/api/cv/es` and `/api/cv/en` from a private Vercel Blob store (`cv/es.pdf`, `cv/en.pdf`).
To publish a new version, replace `CVs/CV_Mateo_Serafini_FullStack_{ES,EN}.pdf`, then:

```sh
vercel env pull .env.local   # once, to get BLOB_READ_WRITE_TOKEN
pnpm cv:upload
```

Without `BLOB_READ_WRITE_TOKEN` the endpoint answers `503`.

## Layout

- `src/pages/` routes (`/`, `/en/`, `/api/contact`)
- `src/components/` page sections
- `src/i18n/` Spanish and English copy
- `src/scene/` voxel scene
- `design/` early HTML prototypes (history only, not deployed)
- `docs/brief.md` project brief
