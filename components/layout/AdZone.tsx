import { cache } from "react";
import { cn } from "@/lib/utils";
import { getPublicClient } from "@/lib/supabase/admin";
import { AdCardWithModal } from "./AdCardWithModal";
import { AdFallbackCard } from "./AdFallbackCard";
import { AdCarousel } from "./AdCarousel";
import type { AdRecord } from "./AdDetailModal";

interface AdZoneProps {
  type: "leaderboard" | "sidebar" | "in-feed";
  className?: string;
}

// Request Deduplication (Pillar B): Share a single active ads DB query across all 3 AdZones on a page
const getActiveAdsCached = cache(async (): Promise<any[]> => {
  try {
    const supabase = getPublicClient();
    const { data: ads, error } = await supabase
      .from("advertisements")
      .select("*")
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (!error && ads) {
      return ads;
    }
    return [];
  } catch {
    return [];
  }
});

export async function AdZone({ type, className }: AdZoneProps) {
  const ads = await getActiveAdsCached();
  const activeAds: AdRecord[] = ads.filter((a: any) => {
    const matchesPlacement = a.ad_placement === type || a.ad_type === type;
    const hasImage = Boolean(
      (a.banner_image_url && a.banner_image_url.trim().length > 0) ||
        (a.creative_url && a.creative_url.trim().length > 0)
    );
    return matchesPlacement && hasImage;
  });

  if (activeAds.length > 0) {
    return (
      <div
        className={cn(
          "w-full",
          type === "leaderboard" && "flex justify-center",
          type === "sidebar" && "flex justify-center",
          className
        )}
      >
        <AdCarousel ads={activeAds} type={type} />
      </div>
    );
  }

  return <AdFallbackCard type={type} className={className} />;
}
