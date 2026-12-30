# HookTos Public Web

This Next.js app owns public marketing, SEO/pSEO, blog, legal, marketplace,
resource, and related public API code. It is built with `basePath: "/web"` and
its pages are mounted at `/web/...` in the unified `apps/app` deployment.

Ownership: public landing/discovery components and SEO/content helpers stay
here. Generator UI, workspace auth/session, and Pro subscription/billing code
belong to `apps/app`; code used by both workspaces belongs in `packages/`.
Shared support and social-link configuration lives in `@hooktos/config`.

The production Vercel project uses Root Directory `apps/app` and owns
`hooktos.com`. Public pages are imported from this workspace into the app's
`/web` route tree; there is no separate web deployment or `WEB_DEPLOYMENT_URL`.
Set `NEXT_PUBLIC_WEB_URL=https://hooktos.com` for canonical URLs and
`NEXT_PUBLIC_APP_URL=https://hooktos.com` for workspace links.

Use `npm run dev` or `npm run dev:app` to verify `/` and `/web` together.
`npm run dev:web` is available for standalone marketing development; browse
`http://localhost:3001/web` (not the standalone app root).
