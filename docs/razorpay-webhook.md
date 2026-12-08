# Razorpay webhook setup

The Razorpay webhook is a server-side backup to the browser's payment verification.
It only applies captured HookTos Pro payments, using the same payment ledger and
`UserUsage` activation logic as client verification.

## Configure Razorpay

1. In Razorpay Dashboard, open **Account & Settings → Webhooks** and add a webhook.
2. Set the webhook URL to
   `https://<your-production-domain>/api/webhooks/razorpay`. For beta, register
   the beta domain as a separate webhook endpoint and use its own signing secret.
   For local testing, expose the local development server through a secure
   tunnel and use that HTTPS URL with the same route.
3. Subscribe to `payment.captured` and `order.paid`. Other events are acknowledged
   and ignored.
4. Set a webhook secret in the Dashboard. This secret is separate from the Razorpay
   API key secret.
5. Add the exact same value as `RAZORPAY_WEBHOOK_SECRET` in the server environment
   for the deployment (or in the local `.env` for development), then redeploy or
   restart the server. Do not use a `NEXT_PUBLIC_` prefix or expose this value to
   browser code.

## Test delivery

1. Use Razorpay test mode and complete a HookTos Pro checkout with a test payment.
2. In **Account & Settings → Webhooks**, open the webhook's delivery log and confirm
   the request to `/api/webhooks/razorpay` receives HTTP `200`.
3. Confirm that the matching `UserUsage` row is premium and that one `PlanPayment`
   row exists for the Razorpay order/payment IDs. Re-delivery should return `200`
   without creating another payment record or extending the same payment twice.
4. If a delivery fails, inspect the server logs and verify the configured webhook
   secret matches the Dashboard value exactly.
