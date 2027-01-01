"use client";

import { useSyncExternalStore, useMemo, useCallback } from "react";
import {
  SitePageConfig,
  DEFAULT_SITE_PAGES,
  getPageIcon,
} from "@/lib/site-pages";
import { dedupedClientFetch } from "@/lib/utils/dedupe";

interface SitePagesState {
  pages: SitePageConfig[];
  isLoading: boolean;
}

const SESSION_CACHE_KEY = "vou_site_pages_cache_v1";
const SESSION_CACHE_TTL_MS = 5 * 60 * 1000;
const SITE_PAGES_UPDATED_EVENT = "vou:site-pages-updated";

// Module-level singleton store so Navbar, Footer, PageStatusGate, and Admin
// share one cached copy without opening per-visitor Supabase Realtime sockets.
let globalState: SitePagesState = {
  pages: DEFAULT_SITE_PAGES,
  isLoading: false,
};

const listeners = new Set<() => void>();
let isFetching = false;
let hasInitiatedFetch = false;
let hasBoundEvents = false;

function emitChange() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (e) {
      console.error("Error in site_pages listener:", e);
    }
  });
}

function readSessionCache(): SitePageConfig[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { pages?: SitePageConfig[]; expiresAt?: number };
    if (
      Array.isArray(parsed?.pages) &&
      parsed.pages.length > 0 &&
      typeof parsed.expiresAt === "number" &&
      Date.now() < parsed.expiresAt
    ) {
      return parsed.pages;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeSessionCache(pages: SitePageConfig[]): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      SESSION_CACHE_KEY,
      JSON.stringify({
        pages,
        expiresAt: Date.now() + SESSION_CACHE_TTL_MS,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchSitePages(bypassCache = false): Promise<SitePageConfig[]> {
  if (typeof window === "undefined") {
    return DEFAULT_SITE_PAGES;
  }

  if (!bypassCache) {
    const cached = readSessionCache();
    if (cached) {
      globalState = { pages: cached, isLoading: false };
      emitChange();
      return globalState.pages;
    }
  }

  if (isFetching) {
    return globalState.pages;
  }
  isFetching = true;

  try {
    const url = bypassCache ? `/api/site-pages?t=${Date.now()}` : "/api/site-pages";
    const res = await dedupedClientFetch(url);
    if (res.ok) {
      const json = (await res.json()) as { success?: boolean; pages?: SitePageConfig[] };
      if (json?.success && Array.isArray(json.pages) && json.pages.length > 0) {
        globalState = { pages: json.pages, isLoading: false };
        writeSessionCache(json.pages);
      }
    }
  } catch (err) {
    console.warn("Failed to fetch /api/site-pages, using defaults:", err);
  } finally {
    globalState = { ...globalState, isLoading: false };
    isFetching = false;
    emitChange();
  }

  return globalState.pages;
}

function handleExternalUpdate() {
  void fetchSitePages(true);
}

function subscribe(callback: () => void) {
  listeners.add(callback);

  if (typeof window !== "undefined") {
    if (!hasInitiatedFetch) {
      hasInitiatedFetch = true;
      void fetchSitePages(false);
    }

    if (!hasBoundEvents) {
      hasBoundEvents = true;
      window.addEventListener(SITE_PAGES_UPDATED_EVENT, handleExternalUpdate);
    }
  }

  return () => {
    listeners.delete(callback);
    if (listeners.size === 0 && typeof window !== "undefined" && hasBoundEvents) {
      hasBoundEvents = false;
      window.removeEventListener(SITE_PAGES_UPDATED_EVENT, handleExternalUpdate);
    }
  };
}

function getSnapshot(): SitePagesState {
  return globalState;
}

const SERVER_SNAPSHOT: SitePagesState = {
  pages: DEFAULT_SITE_PAGES,
  isLoading: false,
};

function getServerSnapshot(): SitePagesState {
  return SERVER_SNAPSHOT;
}

export function useSitePages() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const { pages, isLoading } = state;

  const campusLifeNav = useMemo(() => {
    return pages
      .filter((p) => p.section === "campus_life" && p.is_active && p.show_in_nav)
      .map((p) => ({
        ...p,
        icon: getPageIcon(p.icon_name),
      }));
  }, [pages]);

  const communityNav = useMemo(() => {
    return pages
      .filter((p) => p.section === "community" && p.is_active && p.show_in_nav)
      .map((p) => ({
        ...p,
        icon: getPageIcon(p.icon_name),
      }));
  }, [pages]);

  const mainNavLinks = useMemo(() => {
    return pages
      .filter((p) => p.section === "main_nav" && p.is_active && p.show_in_nav)
      .map((p) => ({
        ...p,
        icon: getPageIcon(p.icon_name),
      }));
  }, [pages]);

  const footerLinks = useMemo(() => {
    return pages.filter((p) => p.is_active && p.show_in_footer);
  }, [pages]);

  const isPageActive = useCallback(
    (hrefOrId: string): boolean => {
      const cleanTarget = hrefOrId.replace(/^\//, "").toLowerCase();
      const match = pages.find(
        (p) =>
          p.id.toLowerCase() === cleanTarget ||
          p.href.replace(/^\//, "").toLowerCase() === cleanTarget
      );
      return match ? match.is_active : true;
    },
    [pages]
  );

  const getPageConfig = useCallback(
    (hrefOrId: string): SitePageConfig | undefined => {
      const cleanTarget = hrefOrId.replace(/^\//, "").toLowerCase();
      return pages.find(
        (p) =>
          p.id.toLowerCase() === cleanTarget ||
          p.href.replace(/^\//, "").toLowerCase() === cleanTarget
      );
    },
    [pages]
  );

  const refresh = useCallback(async () => {
    await fetchSitePages(true);
  }, []);

  return {
    pages,
    campusLifeNav,
    communityNav,
    mainNavLinks,
    footerLinks,
    isPageActive,
    getPageConfig,
    isLoading,
    refresh,
  };
}
