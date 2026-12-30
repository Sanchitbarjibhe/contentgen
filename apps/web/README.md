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
canonical URLs; configure the web project's stable `.vercel.app` deployment
origin as `WEB_DEPLOYMENT_URL` on the app project.

From the repository root, run `npm run dev:web`, `npm run typecheck`, or
`npm run build:web`.
