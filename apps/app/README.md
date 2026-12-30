# HookTos AI Workspace

The private creator workspace is served by this Next.js app. The workspace is
the app root (`/`); the legacy `/dashboard` URL permanently redirects there.
The workspace UI stays at `/`; the marketing pages are mounted at `/web`.

Ownership: generator/workspace UI, auth/session, subscription/billing,
workspace APIs, and admin tools live here. Public marketing, SEO/pSEO,
marketplace, and resource pages are authored in `apps/web` and mounted under
`src/app/web` for the unified deployment; shared modules belong in `packages/`.

Run from the repository root:

```sh
npm run dev:app
npm run typecheck
npm run build:app
```

For local development, the Next.js config loads shared variables from the
repository-root `.env` file. Copy `.env.example` there and provide valid Clerk
keys to enable sign-in and authenticated workspace features.

The workspace shares the root Prisma schema at `../../prisma/schema.prisma`.
Configure the database, Clerk, payment, and analytics variables on the single
Vercel project. Set `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_WEB_URL` to
`https://hooktos.com`; no `WEB_DEPLOYMENT_URL` is needed. Set the Vercel Root
Directory to `apps/app` and deploy this app as the single production project.
Payment keys and signature verification are handled only by server-side route
handlers.
