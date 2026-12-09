"use client";

import { useEffect } from "react";

interface ViewTrackerProps {
  articleId: string;
  slug: string;
}

export function ViewTracker({ articleId, slug }: ViewTrackerProps) {
  useEffect(() => {
    if (!articleId || typeof window === "undefined") return;

    const sessionKey = `vou_vt_${articleId}`;
    try {
      if (sessionStorage.getItem(sessionKey)) {
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    const timer = setTimeout(async () => {
      try {
        try {
          sessionStorage.setItem(sessionKey, "1");
        } catch {
          // Ignore quota errors
        }

        // Combined single POST handles both legacy article_views and site_metrics RPC
        await fetch("/api/articles/view", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ articleId, slug }),
        });
      } catch (err) {
        console.error("Failed to track view:", err);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [articleId, slug]);

  return null;
}
