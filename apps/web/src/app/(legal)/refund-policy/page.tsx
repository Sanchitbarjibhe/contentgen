import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { webPath } from "@hooktos/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import { SUPPORT_EMAIL } from "@/lib/seo/config";

export const metadata: Metadata = buildMetadata({
  title: "Refund & Cancellation Policy | HookTos AI",
  description:
    "Learn how HookTos AI handles plan cancellations, digital-service refunds, payment errors, and refund requests.",
  path: "/refund-policy",
});

function PolicySection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-slate-800 py-8 first:border-0 first:pt-0">
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      <div className="mt-3 space-y-4 text-sm leading-7 text-slate-300">{children}</div>
    </section>
  );
}

export default function RefundPolicyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-14 text-slate-100 sm:px-8 sm:py-20">
      <header className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-300">
          HookTos AI · Legal
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Refund &amp; Cancellation Policy
        </h1>
        <p className="mt-4 text-sm text-slate-400">Last Updated: December 10, 2026</p>
        <p className="mt-6 text-base leading-7 text-slate-300">
          This policy explains how cancellations and refund requests are handled for
          HookTos AI digital products and services. It should be read with our{" "}
          <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/terms-of-service")}>
            Terms of Service
          </Link>{" "}
          and our{" "}
          <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/privacy-policy")}>
            Privacy Policy
          </Link>
          .
        </p>
      </header>

      <article className="rounded-2xl border border-slate-800 bg-slate-900/50 px-6 py-7 sm:px-9 sm:py-9">
        <PolicySection id="cancellation" title="1. Subscription Cancellation">
          <p>
            The current Pro checkout is a one-time purchase for one month of access. It does
            not automatically renew, so there is no future renewal to cancel; access ends
            when the purchased period expires. Billboard placements and other digital
            products are purchased for the duration or access period shown at checkout and
            do not renew unless checkout explicitly says otherwise.
          </p>
          <p>
            If your payment confirmation or account shows a recurring subscription from an
            older or separately offered plan, email{" "}
            <a className="text-indigo-300 underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}?subject=Subscription%20cancellation`}>
              {SUPPORT_EMAIL}
            </a>{" "}
            before its next billing date. Include the account email and subscription or
            payment reference. We will confirm the cancellation status and effective date.
            When a recurring subscription is cancelled, access generally continues through
            the paid period unless the checkout terms or applicable law require otherwise.
          </p>
        </PolicySection>

        <PolicySection id="refund-eligibility" title="2. Refund Eligibility & Non-Refundable Cases">
          <p>
            AI generations and digital content may be delivered or made available
            immediately. Because of this, payments for a plan or digital product that has
            been used, accessed, or delivered are generally non-refundable, including unused
            time after access has begun, except where a refund is required by law or approved
            after review.
          </p>
          <p>
            If you believe you were charged twice, charged in error, or successfully charged
            but did not receive the paid access or product, contact us. We will review the
            payment and delivery records. If we confirm a duplicate or billing error, or a
            payment was captured without the corresponding value being delivered, we will
            correct the issue or arrange an appropriate refund where applicable.
          </p>
          <p>
            A checkout that was cancelled or failed before payment capture is not a completed
            purchase and does not itself qualify for a refund. Any exceptions are assessed
            individually and do not limit rights that cannot be waived under applicable law.
          </p>
        </PolicySection>

        <PolicySection id="request" title="3. How to Request a Refund or Support">
          <p>
            Email{" "}
            <a className="text-indigo-300 underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}?subject=Refund%20or%20billing%20support`}>
              {SUPPORT_EMAIL}
            </a>{" "}
            from the email associated with your account, and include:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Your registered email address.</li>
            <li>The payment, order, or transaction ID from your receipt.</li>
            <li>The date and amount charged, plus the payment provider used (Razorpay or Stripe).</li>
            <li>A short explanation of the issue and the product or plan involved.</li>
          </ul>
          <p>
            Do not email full card numbers, security codes, passwords, or other sensitive
            payment credentials. We may ask for additional non-sensitive information to
            verify the transaction.
          </p>
        </PolicySection>

        <PolicySection id="processing" title="4. Review & Refund Processing Timeline">
          <p>
            We review requests against the payment and service records and will reply to the
            email you provide. If a refund is approved, we submit it through the original
            payment provider, such as Razorpay or Stripe, to the original payment method
            where supported. For Razorpay payments, our support team verifies the order and
            captured payment, then submits an approved refund through Razorpay. Razorpay and
            the customer&apos;s bank or payment method handle the subsequent processing; a
            refund is not automatic merely because a request was sent.
          </p>
          <p>
            We will confirm the expected processing estimate when we approve the refund.
            After submission, the time for the credit to appear depends on the payment
            provider, bank, and original payment method; those processing times are outside
            HookTos AI&apos;s control.
          </p>
        </PolicySection>

        <PolicySection id="contact" title="5. Contact">
          <p>
            For cancellation, refund, or billing support, email{" "}
            <a className="text-indigo-300 underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </PolicySection>
      </article>
    </main>
  );
}
