/**
 * Fires a best-effort on-demand ISR purge so Edge caches update immediately
 * after dashboard mutations without needing short global revalidate intervals.
 */
export function triggerRevalidate(paths: string[]): void {
  if (typeof window === "undefined") return;
  fetch("/api/revalidate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paths }),
  }).catch(() => {});
}
