"use client";

import { GlobalErrorBoundary } from "@hooktos/ui/ErrorBoundaries";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <GlobalErrorBoundary area="workspace" error={error} retry={retry} />
  );
}
