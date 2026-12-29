// app/layout.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "@hooktos/ui/globals.css";
import GoogleAnalytics from "@hooktos/ui/GoogleAnalytics";
import { hasClerkConfiguration } from "@hooktos/config/auth";
import { Analytics } from "@vercel/analytics/next"
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: 'HookTos AI Workspace',
  description: 'Private HookTos AI creator workspace.',
  icons: { icon: "/web/favicon.ico" },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      noarchive: true,
      nosnippet: true,
    },
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} min-h-screen bg-slate-950 font-sans text-zinc-100 antialiased`}
        suppressHydrationWarning
      >
        <GoogleAnalytics />
        {hasClerkConfiguration() ? (
          <ClerkProvider appearance={{ variables: { colorPrimary: "#4F46E5" } }}>
            {children}
            <Analytics />
          </ClerkProvider>
        ) : (
          <>
            {children}
            <Analytics />
          </>
        )}
      </body>
    </html>
  );
}
