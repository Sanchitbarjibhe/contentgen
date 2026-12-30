# HookTos AI

HookTos AI is an npm-workspaces monorepo with a public SEO/discovery site,
a creator workspace, and shared packages.

## Workspaces

- `apps/web`: public marketing pages, hooks, blog, resources, marketplace,
  pricing, legal pages, and their public API routes. It is served at `/web/...`.
- `apps/app`: the main creator workspace at `/`. `/dashboard` permanently
  redirects to `/`.
- `packages/*`: shared configuration, database client, payments, types, UI,
  and utilities. App-only workspace/auth/billing code stays in `apps/app`;
  public SEO/marketing code stays in `apps/web`.
- `prisma/`: shared Prisma schema and seed configuration.

## Development

```sh
npm install
npm run dev:web
npm run dev:app
npm run typecheck
npm run lint
npm run build
```

Set environment variables in the corresponding Vercel project. The Prisma
schema is at `prisma/schema.prisma`; database migrations and seeding are run
from the repository root.

## Routing and deployment

`https://hooktos.com/` is the main workspace. Public SEO and discovery pages
are served at `https://hooktos.com/web/...` and provide a **Try HookTos AI**
link back to `/`. `/dashboard` permanently redirects to `/`; `/?view=landing`
opens `/web`.

Create two Vercel projects from this repository:

1. Workspace/app project: Root Directory `apps/app`; assign `hooktos.com` as
   its production domain. Optionally add `app.hooktos.com` as an alias that
   redirects to `hooktos.com`. Set `NEXT_PUBLIC_APP_URL` and
   `NEXT_PUBLIC_WEB_URL` to `https://hooktos.com`. Set `WEB_DEPLOYMENT_URL` to
   the public web project's stable Vercel deployment origin, such as
   `https://<web-project>.vercel.app`.
2. Public web project: Root Directory `apps/web`; do not assign it a public
   custom domain. Set `NEXT_PUBLIC_WEB_URL` and `NEXT_PUBLIC_APP_URL` to
   `https://hooktos.com`. The app project rewrites both `/web` and
   `/web/:path*` to the separate deployment origin; never set
   `WEB_DEPLOYMENT_URL` to `https://hooktos.com` or an app-project Vercel
   domain. The app build rejects a web deployment URL matching configured
   public origins or Vercel app deployment domains.

Configure database, Clerk, payment, and analytics variables as needed.
`WEB_DEPLOYMENT_URL` is server-side; keep `RAZORPAY_KEY_SECRET` and
`RAZORPAY_WEBHOOK_SECRET` server-only.

## Optional integrations

Trending audio and hashtag pages use sample data by default. To load live
results, configure `APIFY_API_KEY`, `APIFY_TRENDING_AUDIO_TASK_ID`, and
`APIFY_TRENDING_HASHTAG_TASK_ID` as server-side environment variables.
Responses are cached and revalidated every two hours.

Use PostgreSQL with Prisma. If `DATABASE_URL` is a PgBouncer
transaction-pooling URL, include `pgbouncer=true`; set `DIRECT_URL` to a direct
PostgreSQL connection for schema operations.
