"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Radio, ChevronLeft, ChevronRight, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export interface BreakingNewsItem {
  id: string;
  title: string;
  slug: string;
}

interface BreakingNewsProps {
  initialItems?: BreakingNewsItem[];
}

export function BreakingNews({ initialItems }: BreakingNewsProps) {
  const [newsItems, setNewsItems] = useState<BreakingNewsItem[]>(initialItems || []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Skip redundant client fetch when server ISR already supplied verified recent items
    if (initialItems !== undefined) return;

    const fetchUrgentStories = async () => {
      try {
        const supabase = createClient();
        const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

        const { data, error } = await supabase
          .from("articles")
          .select("id, title, slug, is_pinned, published_at")
          .eq("status", "published")
          .or(`is_pinned.eq.true,published_at.gte.${cutoff}`)
          .order("published_at", { ascending: false })
          .limit(3);

        if (!error && data) {
          setNewsItems(
            data.map((item: any) => ({
              id: item.id,
              title: item.title,
              slug: item.slug,
            }))
          );
        }
      } catch {
        // Non-blocking fallback
      }
    };

    fetchUrgentStories();
  }, [initialItems]);

  useEffect(() => {
    if (newsItems.length <= 1 || dismissed) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % newsItems.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [newsItems.length, dismissed]);

  if (dismissed || newsItems.length === 0) {
    return null;
  }

  const current = newsItems[activeIndex % newsItems.length];

  return (
    <div
      role="region"
      aria-label="Urgent campus updates"
      className="bg-upsa-navy dark:bg-[#0B1628] text-white border-b border-upsa-gold/30"
    >
      <div className="container mx-auto px-4 h-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-upsa-gold text-upsa-navy text-[11px] font-extrabold uppercase tracking-wider rounded-sm shrink-0">
            <Radio className="h-3 w-3" aria-hidden="true" />
            <span>Latest</span>
          </span>
          <Link
            href={`/articles/${current.slug}`}
            className="text-xs sm:text-sm font-medium text-white hover:text-upsa-gold transition-colors truncate"
          >
            {current.title}
          </Link>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {newsItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + newsItems.length) % newsItems.length)
                }
                aria-label="Previous update"
                className="p-1.5 text-slate-300 hover:text-white rounded transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % newsItems.length)}
                aria-label="Next update"
                className="p-1.5 text-slate-300 hover:text-white rounded transition-colors cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss update bar"
            className="p-1.5 text-slate-300 hover:text-white rounded transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
