# HookTos AI Workspace

The private creator workspace is served by this Next.js app. The workspace is
the app root (`/`); the legacy `/dashboard` URL permanently redirects there.
This project has no public marketing navigation or footer.

Ownership: generator/workspace UI, auth/session, subscription/billing,
workspace APIs, and admin tools live here. Public marketing, SEO/pSEO,
marketplace, and resource pages belong to `apps/web`; only shared modules
belong in `packages/`.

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
Configure the database, Clerk, payment, and analytics environment variables
for this Vercel project. `WEB_DEPLOYMENT_URL` must be the separate
`apps/web` Vercel deployment origin (not `NEXT_PUBLIC_WEB_URL`). Payment keys
and signature verification are handled only by server-side route handlers.
