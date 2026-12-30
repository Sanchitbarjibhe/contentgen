import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { webPath } from "@hooktos/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import { SITE, SUPPORT_EMAIL } from "@/lib/seo/config";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy | HookTos AI",
  description:
    "Learn what information HookTos AI collects, how it is used, and the choices available to you.",
  path: "/privacy-policy",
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

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-14 text-slate-100 sm:px-8 sm:py-20">
      <header className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-300">
          HookTos AI · Legal
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-4 text-sm text-slate-400">Last Updated: December 10, 2026</p>
        <p className="mt-6 text-base leading-7 text-slate-300">
          This policy describes how HookTos AI handles information when you use{" "}
          <a className="text-indigo-300 underline underline-offset-4" href={SITE.webUrl}>
            {SITE.webUrl}
          </a>
          . For browser storage details, see our{" "}
          <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/cookie-policy")}>
            Cookie Policy
          </Link>
          .
        </p>
      </header>

      <article className="rounded-2xl border border-slate-800 bg-slate-900/50 px-6 py-7 sm:px-9 sm:py-9">
        <PolicySection id="information" title="1. Information We Collect">
          <p>
            Depending on the features you use, we may process:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              Account details such as your email address and profile information when
              sign-in is enabled through Clerk.
            </li>
            <li>
              Prompts and inputs you submit to the generator, including the topic, niche,
              and target platform, together with the generated hooks and related results.
              Generation history and usage records are stored in our application database
              and associated with a browser identifier or account.
            </li>
            <li>
              Information you submit for a marketplace listing or resource interaction,
              such as business listing details and resource likes.
            </li>
            <li>
              Transaction metadata needed to verify purchases, provide access, and respond
              to billing questions, such as order and payment identifiers, amount, currency,
              product, payment status, and transaction date.
            </li>
            <li>
              Basic request and device information processed to operate and protect the
              service, and usage data from analytics tools where enabled.
            </li>
          </ul>
          <p>
            Razorpay and Stripe process payment credentials through their payment
            experiences. HookTos AI does not store raw card numbers, card security codes,
            UPI PINs, or other raw card/UPI credentials on our servers.
          </p>
        </PolicySection>

        <PolicySection id="use" title="2. How We Use Information">
          <p>We use information to:</p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Provide, personalize, and maintain generator, account, marketplace, and purchased-resource features.</li>
            <li>Send the text you choose to submit to our AI generation provider and return generated results.</li>
            <li>Track usage limits, verify transactions, grant paid access, prevent fraud, and provide support.</li>
            <li>Protect the service, diagnose errors, and understand aggregate product usage.</li>
            <li>Meet legal obligations and enforce our Terms of Service.</li>
          </ul>
          <p>
            Do not include passwords, payment credentials, or other sensitive personal
            information in a prompt.
          </p>
        </PolicySection>

        <PolicySection id="providers" title="3. Service Providers">
          <p>
            We use the following providers in the application, as applicable to the
            features you use:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <a className="text-indigo-300 underline underline-offset-4" href="https://clerk.com/legal/privacy">
                Clerk
              </a>{" "}
              provides account authentication when configured.
            </li>
            <li>
              <a className="text-indigo-300 underline underline-offset-4" href="https://groq.com/privacy-policy/">
                Groq
              </a>{" "}
              processes submitted generator prompts to produce AI output.
            </li>
            <li>
              <a className="text-indigo-300 underline underline-offset-4" href="https://razorpay.com/privacy/">
                Razorpay
              </a>{" "}
              and{" "}
              <a className="text-indigo-300 underline underline-offset-4" href="https://stripe.com/privacy">
                Stripe
              </a>{" "}
              process payments, depending on checkout region and product.
            </li>
            <li>
              Google Analytics may be loaded in production when a measurement ID is
              configured. Analytics storage defaults to denied and is updated based on
              your consent choice.
            </li>
            <li>
              Vercel Analytics is integrated to measure site usage. The analytics provider
              may process technical and usage information to provide that service.
            </li>
          </ul>
          <p>
            These providers process information under their own privacy terms and our
            instructions where applicable. We do not sell personal information.
          </p>
        </PolicySection>

        <PolicySection id="sharing" title="4. When We Share Information">
          <p>
            We share only information needed with the service providers described above,
            with a successor in connection with a business transfer, or when disclosure is
            reasonably required to protect rights, prevent abuse, comply with law, or
            respond to valid legal process. We do not make prompts or account details
            public unless you choose to publish information, such as a business listing.
          </p>
        </PolicySection>

        <PolicySection id="retention" title="5. Security & Retention">
          <p>
            We use reasonable safeguards designed to protect information, including
            HTTPS for site connections and server-side handling of payment secrets.
            No method of transmission or storage is completely secure.
          </p>
          <p>
            We keep information for as long as needed to provide the service, maintain
            usage and transaction records, resolve disputes, prevent abuse, and meet
            legal obligations. Retention periods may vary by record type. You can ask us
            to review or delete information associated with you; some records may need to
            be retained where the law requires or permits it.
          </p>
        </PolicySection>

        <PolicySection id="rights" title="6. Your Choices & Rights">
          <p>
            Depending on where you live, you may have rights to request access to,
            correction of, deletion of, or a copy of personal information, or to object
            to or restrict certain processing. You can also manage analytics consent
            and browser storage as described in our{" "}
            <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/cookie-policy")}>
              Cookie Policy
            </Link>
            . To make a privacy request, email us from the account address where
            possible and describe the request. We may need to verify your identity.
          </p>
        </PolicySection>

        <PolicySection id="children" title="7. Children">
          <p>
            HookTos AI is not intended for children who are not legally permitted to use
            the service in their jurisdiction. We do not knowingly collect personal
            information from children in violation of applicable law. Contact us if you
            believe a child has provided information so we can review it.
          </p>
        </PolicySection>

        <PolicySection id="changes" title="8. Changes to This Policy">
          <p>
            We may update this policy as the service or applicable requirements change.
            We will post the revised version here and update the date above. Continued
            use after an update is subject to the revised policy to the extent allowed
            by law.
          </p>
        </PolicySection>

        <PolicySection id="contact" title="9. Contact">
          <p>
            Questions or requests about privacy? Email{" "}
            <a className="text-indigo-300 underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>{" "}
            or visit{" "}
            <a className="text-indigo-300 underline underline-offset-4" href={SITE.webUrl}>
              {SITE.webUrl}
            </a>
            .
          </p>
        </PolicySection>
      </article>
    </main>
  );
}
