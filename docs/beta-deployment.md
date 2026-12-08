# Beta deployment and payment testing

The `beta` branch is the pre-production integration branch; `main` remains the
Vercel Production branch. `.env.beta.example` is a variable checklist, not a
file Next.js loads automatically. Keep actual credentials in Vercel or an
ignored local `.env` file, never in Git.

## Configure Vercel

1. In **Project Settings → Git**, keep `main` as the Production Branch. Push
   `beta` to make its deployments Preview deployments; restrict production
   variables to the Production environment.
2. In **Settings → Environment Variables**, set the variables in
   `.env.beta.example` for Preview and target them to the `beta` branch where
   Vercel offers branch targeting. Use a separate beta database, Clerk test
   credentials, Razorpay test keys, Stripe test keys, and beta webhook secrets.
   The Razorpay public key ID must match `RAZORPAY_KEY_ID`.
3. Keep `ALLOW_LIVE_ONE_RUPEE_TEST` unset or `false` in Production. The code
   only enables this test for local development or a Vercel Preview whose Git
   branch is exactly `beta`. Set it to `true` only when intentionally testing
   the ₹1 order. With live Razorpay keys, that test charges a real ₹1; start
   with test-mode keys for normal checkout and webhook verification.
4. Add the registered beta domain under **Settings → Domains**, assign it to
   the beta branch deployment, and configure the DNS records Vercel displays.
   Set `NEXT_PUBLIC_APP_URL` in the beta Preview environment to the exact HTTPS
   origin.
5. Configure separate webhook endpoints on the beta domain:
   - Razorpay: `https://beta.example.com/api/webhooks/razorpay`
   - Stripe: `https://beta.example.com/api/webhook/stripe`

   Save each provider's beta webhook signing secret only as a server-side
   Preview variable. Keep production webhook URLs and secrets separate.

`NEXT_PUBLIC_*` values are intentionally public and are embedded in browser
bundles. Never name or store `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`,
`STRIPE_SECRET_KEY`, or either provider's webhook secret with a `NEXT_PUBLIC_`
prefix.

## Verify beta before production

1. Confirm the deployment uses the beta domain and the beta database.
2. Complete test-mode checkout for Razorpay and Stripe as applicable. In each
   provider dashboard, confirm beta webhook deliveries succeed and verify that
   the expected payment/subscription state appears in the beta database.
3. If explicitly enabled, confirm `/api/checkout-config` reports
   `allowOneRupeeTest: true` on beta; confirm it is `false` on Production and
   that the ₹1 action is absent there. The standard India Pro checkout remains
   the existing ₹810 amount.
4. Leave the production test flag unset or `false`; configure production keys,
   database, app origin, and webhook secrets independently after approval.

## Branch commands and promotion

Push the current beta branch (its upstream is already `origin/beta`):

```bash
git status --short --branch
git switch beta
git push -u origin beta
```

For later updates, commit the intended changes on `beta` and run
`git push origin beta`. Review the resulting Vercel Preview on the registered
beta domain.

After verification, open a pull request from `beta` to `main`. If GitHub reports
the branches need updating, merge the latest `main` into `beta`, resolve any
conflicts there, rerun verification, and push beta:

```bash
git fetch origin
git switch beta
git merge origin/main
npx tsc --noEmit
npm run lint
git push origin beta
```

Merge the reviewed pull request only after its checks pass. Confirm the Vercel
Production deployment uses Production-scoped variables and the test flag is
disabled. Keep `beta` for subsequent pre-production testing.
