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
npm run dev
npm run dev:app
npm run dev:web
npm run typecheck
npm run lint
npm run build
```

`npm run dev` and `npm run dev:app` run the unified app at `http://localhost:3000`,
where `/` is the creator workspace and `/web` is the marketing landing page.
`npm run dev:web` runs the standalone marketing workspace at port 3001; because
that workspace has `basePath: "/web"`, its root URL intentionally returns 404.

Set environment variables in the Vercel project. The Prisma schema is at
`prisma/schema.prisma`; database migrations and seeding are run from the
repository root.

## Routing and deployment

`https://hooktos.com/` is the main workspace. Public SEO and discovery pages
are served at `https://hooktos.com/web/...` and provide a **Try HookTos AI**
link back to `/`. `/dashboard` permanently redirects to `/`; `/?view=landing`
opens `/web`.

Use one Vercel project and deployment for the monorepo. Set its Root Directory
to `apps/app` and assign `hooktos.com` to that project. The app deployment
serves the workspace at `/` and mounts the marketing workspace from `apps/web`
at `/web` and `/web/*`; it does not proxy to a second deployment. Set
`NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_WEB_URL` to `https://hooktos.com`.
Do not configure `WEB_DEPLOYMENT_URL` or create a separate production Vercel
project for `apps/web`.

Configure database, Clerk, payment, and analytics variables as needed.
Keep `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` server-only.

## Optional integrations

Trending audio and hashtag pages use sample data by default. To load live
results, configure `APIFY_API_KEY`, `APIFY_TRENDING_AUDIO_TASK_ID`, and
`APIFY_TRENDING_HASHTAG_TASK_ID` as server-side environment variables.
Responses are cached and revalidated every two hours.

Use PostgreSQL with Prisma. If `DATABASE_URL` is a PgBouncer
transaction-pooling URL, include `pgbouncer=true`; set `DIRECT_URL` to a direct
PostgreSQL connection for schema operations.
