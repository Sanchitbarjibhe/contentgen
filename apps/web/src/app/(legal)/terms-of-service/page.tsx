import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { webPath } from "@hooktos/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import { SITE, SUPPORT_EMAIL } from "@/lib/seo/config";

export const metadata: Metadata = buildMetadata({
  title: "Terms of Service | HookTos AI",
  description:
    "Read the terms that apply when you use HookTos AI's AI hook generator, creator tools, and marketplace.",
  path: "/terms-of-service",
});

function TermsSection({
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

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-14 text-slate-100 sm:px-8 sm:py-20">
      <header className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-300">
          HookTos AI · Legal
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Terms of Service
        </h1>
        <p className="mt-4 text-sm text-slate-400">Last Updated: December 10, 2026</p>
        <p className="mt-6 text-base leading-7 text-slate-300">
          These Terms govern your access to and use of HookTos AI at{" "}
          <a className="text-indigo-300 underline underline-offset-4" href={SITE.webUrl}>
            hooktos.com
          </a>
          , including our AI hook generator, creator tools, and marketplace.
        </p>
      </header>

      <article className="rounded-2xl border border-slate-800 bg-slate-900/50 px-6 py-7 sm:px-9 sm:py-9">
        <TermsSection id="acceptance" title="1. Acceptance of Terms & Eligibility">
          <p>
            By accessing or using HookTos AI, you agree to these Terms and our{" "}
              <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/privacy-policy")}>
                Privacy Policy
              </Link>
              ,{" "}
              <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/cookie-policy")}>
                Cookie Policy
              </Link>
              , and{" "}
            <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/refund-policy")}>
              Refund &amp; Cancellation Policy
            </Link>
            . If you do not agree, do not use the service. You must have the legal capacity to
            enter into a binding agreement where you live. If local law permits a minor to use
            the service with a parent or guardian&apos;s consent, that adult is responsible for
            the minor&apos;s use.
          </p>
          <p>
            If you use HookTos AI for a business or organization, you confirm that you are
            authorized to accept these Terms on its behalf.
          </p>
        </TermsSection>

        <TermsSection id="account" title="2. Account Registration & Security">
          <p>
            Some features require an account or browser-linked profile. Provide accurate
            information, keep your sign-in credentials and devices secure, and promptly tell
            us if you suspect unauthorized access. You are responsible for activity carried
            out through your account, except where applicable law says otherwise.
          </p>
          <p>
            Do not share or transfer access in a way that circumvents plan limits or exposes
            another person&apos;s information. We may ask you to verify account ownership before
            helping with payments or access.
          </p>
        </TermsSection>

        <TermsSection id="service-and-ai" title="3. Service Description & AI Output Disclaimer">
          <p>
            HookTos AI provides tools that generate hooks, captions, and other creator
            suggestions, along with related research and marketplace features. Features,
            availability, and plan limits may change.
          </p>
          <p>
            AI-generated content can be inaccurate, incomplete, similar to content generated
            for others, or unsuitable for your purpose. Outputs are suggestions, not a promise
            of originality, accuracy, audience reach, engagement, or business results. Review
            and edit every output before using or publishing it. You are responsible for
            checking facts, permissions, copyright and other third-party rights, and the rules
            and terms of any platform where you publish.
          </p>
          <p>
            Marketplace listings and third-party links are provided for discovery. Unless we
            expressly say otherwise, HookTos AI does not operate, endorse, or guarantee a
            listed business or its products and services.
          </p>
        </TermsSection>

        <TermsSection id="acceptable-use" title="4. Acceptable Use & Prohibited Activities">
          <p>You may not use HookTos AI to:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Break the law, infringe another person&apos;s rights, or create or distribute harmful content.</li>
            <li>Abuse, disrupt, overload, reverse engineer, or interfere with the service or its security.</li>
            <li>Scrape, harvest, or collect data from the service without our written permission.</li>
            <li>Attempt unauthorized access to accounts, systems, data, or payment flows.</li>
            <li>Bypass usage limits, impersonate another person, or misrepresent a business listing.</li>
          </ul>
          <p>
            We may investigate suspected misuse and restrict access where reasonably
            necessary to protect users, the service, or others, or to comply with law.
          </p>
        </TermsSection>

        <TermsSection id="pricing" title="5. Pricing, Payments & Billing">
          <p>
            Prices, currency, included features, and applicable taxes or fees are shown at
            checkout before you pay. Payments are processed by the payment provider shown at
            checkout, including Razorpay or Stripe. Their payment terms also apply to your
            transaction.
          </p>
          <p>
            The current Pro checkout is a one-time purchase for one month of access and does
            not automatically renew. Free usage currently allows up to five generations per
            day; Pro currently has no daily generation cap. Other paid digital products or
            marketplace placements may have separate prices and durations, which are shown
            when offered.
          </p>
          <p>
            Older or separately offered recurring subscriptions, if any remain active, may
            renew according to the terms shown when purchased. Contact{" "}
            <a className="text-indigo-300 underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>{" "}
            before the next renewal if you need help cancelling one. Do not submit a
            fraudulent or knowingly inaccurate payment dispute; contact us first so we can
            investigate. This does not limit rights you have under applicable law or your
            payment provider&apos;s rules.
          </p>
        </TermsSection>

        <TermsSection id="intellectual-property" title="6. Intellectual Property">
          <p>
            As between you and HookTos AI, you retain any rights you have in the text or other
            material you submit. Subject to applicable law and third-party rights, you may use
            generated outputs. We do not promise that an output is unique or that you can
            obtain exclusive rights in it.
          </p>
          <p>
            HookTos AI and its underlying software, design, branding, and other platform
            materials belong to HookTos AI or its licensors and are protected by applicable
            intellectual-property laws. These Terms do not transfer ownership of those
            materials to you.
          </p>
        </TermsSection>

        <TermsSection id="termination" title="7. Suspension & Termination">
          <p>
            You may stop using the service at any time. We may suspend or end access for a
            material breach of these Terms, suspected fraud or abuse, a security risk, legal
            requirements, or where we discontinue a feature or the service. Where reasonably
            practicable, we will provide notice and an opportunity to address the issue.
          </p>
          <p>
            Ending access does not automatically create a refund entitlement. Refunds and
            cancellation requests are handled under our{" "}
            <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/refund-policy")}>
              Refund &amp; Cancellation Policy
            </Link>
            , subject to applicable law.
          </p>
        </TermsSection>

        <TermsSection id="liability" title="8. Limitation of Liability">
          <p>
            To the maximum extent permitted by law, HookTos AI is provided on an
            &quot;as available&quot; basis, without guarantees that it will be uninterrupted,
            error-free, or suitable for a particular purpose. To the maximum extent permitted
            by law, HookTos AI will not be liable for indirect, incidental, special, or
            consequential loss arising from your use of the service.
          </p>
          <p>
            Nothing in these Terms excludes or limits liability or consumer rights that
            cannot lawfully be excluded or limited. Where liability may be limited, it is
            limited to the amount you paid us for the affected service in the 12 months before
            the event giving rise to the claim.
          </p>
        </TermsSection>

        <TermsSection id="governing-law" title="9. Governing Law">
          <p>
            These Terms are governed by the laws applicable to the HookTos AI service and
            your use of it, without limiting mandatory consumer protections or rights that
            apply in your jurisdiction. Any dispute may be brought before a court or tribunal
            with jurisdiction under applicable law.
          </p>
        </TermsSection>

        <TermsSection id="contact" title="10. Contact Information">
          <p>
            Questions about these Terms? Email{" "}
            <a className="text-indigo-300 underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </TermsSection>
      </article>
    </main>
  );
}
