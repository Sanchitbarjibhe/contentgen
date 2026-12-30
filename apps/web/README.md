# HookTos Public Web

This Next.js app owns public marketing, SEO/pSEO, blog, legal, marketplace,
resource, and related public API code. It is built with `basePath: "/web"` and
is exposed through the app deployment's `/web/...` rewrite.

Ownership: public landing/discovery components and SEO/content helpers stay
here. Generator UI, workspace auth/session, and Pro subscription/billing code
belong to `apps/app`; code used by both workspaces belongs in `packages/`.
Shared support and social-link configuration lives in `@hooktos/config`.

The Vercel Root Directory is `apps/web`. Do not assign this project the
`hooktos.com` domain. Set `NEXT_PUBLIC_WEB_URL=https://hooktos.com` for
canonical URLs and `NEXT_PUBLIC_APP_URL=https://hooktos.com` for workspace
links. The app project's Root Directory is `apps/app` and it owns
`hooktos.com`, so `/` remains the creator workspace. Set
`WEB_DEPLOYMENT_URL` on the app project to this project's stable `.vercel.app`
deployment origin; the app proxies `/web` and `/web/:path*` there. Do not set
`WEB_DEPLOYMENT_URL` on this `apps/web` project: it is only used by
`apps/app` and must never point back to the app deployment or public domain.

From the repository root, run `npm run dev:web`, `npm run typecheck`, or
`npm run build:web`.
