"use client";

import { useEffect } from "react";

type BoundaryProps = {
  error: Error & { digest?: string };
  retry: () => void;
  area: "workspace" | "web";
};

export function RouteErrorBoundary({ error, retry, area }: BoundaryProps) {
  useEffect(() => {
    console.error(`[${area}] Route render failed:`, error);
  }, [area, error]);

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center text-slate-100">
      <h1 className="text-2xl font-bold">This page could not load</h1>
      <p className="mt-3 max-w-lg text-slate-400">
        Something went wrong while loading this page. Please try again.
      </p>
      {error.digest ? (
        <p className="mt-2 text-xs text-slate-500">
          Reference: {error.digest}
        </p>
      ) : null}
      <button
        className="mt-6 rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-500"
        onClick={() => retry()}
        type="button"
      >
        Try again
      </button>
    </main>
  );
}

export function GlobalErrorBoundary({ error, retry, area }: BoundaryProps) {
  useEffect(() => {
    console.error(`[${area}] Root layout render failed:`, error);
  }, [area, error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "#020617",
          color: "#f8fafc",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            boxSizing: "border-box",
            textAlign: "center",
          }}
        >
          <title>Something went wrong | HookTos AI</title>
          <h1 style={{ fontSize: "1.5rem", margin: 0 }}>
            HookTos AI could not load
          </h1>
          <p style={{ maxWidth: "32rem", color: "#94a3b8", lineHeight: 1.6 }}>
            An unexpected error occurred. Please try again in a moment.
          </p>
          {error.digest ? (
            <p style={{ color: "#64748b", fontSize: "0.75rem" }}>
              Reference: {error.digest}
            </p>
          ) : null}
          <button
            onClick={() => retry()}
            style={{
              marginTop: "12px",
              border: 0,
              borderRadius: "8px",
              background: "#4f46e5",
              color: "white",
              padding: "10px 18px",
              fontSize: "0.95rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
            type="button"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
