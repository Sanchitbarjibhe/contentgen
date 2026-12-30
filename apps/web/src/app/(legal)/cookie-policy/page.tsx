import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { webPath } from "@hooktos/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import { SITE, SUPPORT_EMAIL } from "@/lib/seo/config";

export const metadata: Metadata = buildMetadata({
  title: "Cookie Policy | HookTos AI",
  description:
    "Understand the essential cookies, browser storage, and optional analytics used by HookTos AI.",
  path: "/cookie-policy",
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

export default function CookiePolicyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-14 text-slate-100 sm:px-8 sm:py-20">
      <header className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-300">
          HookTos AI · Legal
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Cookie Policy
        </h1>
        <p className="mt-4 text-sm text-slate-400">Last Updated: December 10, 2026</p>
        <p className="mt-6 text-base leading-7 text-slate-300">
          This policy explains cookies and similar browser storage used at{" "}
          <a className="text-indigo-300 underline underline-offset-4" href={SITE.webUrl}>
            {SITE.webUrl}
          </a>
          . For broader data practices, read our{" "}
          <Link className="text-indigo-300 underline underline-offset-4" href={webPath("/privacy-policy")}>
            Privacy Policy
          </Link>
          .
        </p>
      </header>

      <article className="rounded-2xl border border-slate-800 bg-slate-900/50 px-6 py-7 sm:px-9 sm:py-9">
        <PolicySection id="cookies" title="1. What Cookies & Browser Storage Are">
          <p>
            Cookies are small files saved by a website in your browser. Similar
            technologies, including local storage, can save preferences in your
            browser without being cookies. We use these technologies to keep core
            features working, remember your choices, and measure site usage where
            enabled.
          </p>
        </PolicySection>

        <PolicySection id="categories" title="2. What We Use">
          <h3 className="font-semibold text-slate-100">Strictly necessary and account cookies</h3>
          <p>
            When used, the application sets an HTTP-only, same-site browser identifier
            cookie named <code className="text-indigo-200">anon_id</code> to associate
            generator usage and purchases with the same browser. It can persist for up
            to one year. Resource interactions may use the HTTP-only{" "}
            <code className="text-indigo-200">hooktos_resource_visitor</code> cookie,
            also for up to one year. Clerk may set authentication and session cookies
            when account sign-in is configured. Purchased resource access can use
            HTTP-only entitlement cookies scoped to the resource area. These support
            account, usage, security, and paid-access features.
          </p>

          <h3 className="font-semibold text-slate-100">Preferences</h3>
          <p>
            We save your analytics choice in browser local storage under{" "}
            <code className="text-indigo-200">hooktos_consent</code>, with a value of
            granted or denied. This is not a cookie. It lets the site remember your
            choice when you return.
          </p>

          <h3 className="font-semibold text-slate-100">Analytics, when enabled</h3>
          <p>
            Google Analytics loads only in production when a valid measurement ID is
            configured. Its storage defaults to denied; if you accept analytics, Google
            may use cookies or similar identifiers for measurement. If you decline,
            analytics storage remains denied. Vercel Analytics is also integrated to
            provide site usage measurement. Payment providers may use their own browser
            technologies when you interact with their checkout.
          </p>
        </PolicySection>

        <PolicySection id="manage" title="3. How to Manage or Clear Storage">
          <p>
            You can accept or decline analytics when the consent notice appears. To
            change a saved choice, remove the site&apos;s{" "}
            <code className="text-indigo-200">hooktos_consent</code> local-storage item
            in your browser&apos;s site settings and reload; the consent notice will appear
            again. You can also block or delete cookies and clear site data using your
            browser&apos;s privacy or security settings. Blocking necessary cookies may
            prevent sign-in, usage tracking, or purchased content from working.
          </p>
          <p>
            Browser instructions differ by browser and device. Check your browser&apos;s
            help pages for the current steps to clear cookies, local storage, or other
            site data.
          </p>
        </PolicySection>

        <PolicySection id="changes" title="4. Changes to This Policy">
          <p>
            We may update this policy when our storage practices or features change.
            We will post the current version here and update the date above.
          </p>
        </PolicySection>

        <PolicySection id="contact" title="5. Contact">
          <p>
            Questions about cookies or browser storage? Email{" "}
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
