"use client";

import { RouteErrorBoundary } from "@hooktos/ui/ErrorBoundaries";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <RouteErrorBoundary area="web" error={error} retry={retry} />;
}
