import type { TodayHolidayResponse, UpcomingHolidayResponse } from "@/lib/holidays/types";

let todayPromise: Promise<TodayHolidayResponse | null> | null = null;
let upcomingPromise: Promise<UpcomingHolidayResponse | null> | null = null;

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Fetches today's holiday status at most once per browser session per day
 * and shares the same in-flight promise across HolidayAmbientBar and HolidayGreetingModal.
 */
export async function getTodayHolidayCached(): Promise<TodayHolidayResponse | null> {
  if (typeof window === "undefined") return null;

  const dateKey = `vou_cache_holiday_today_${getTodayDateKey()}`;
  try {
    const cached = sessionStorage.getItem(dateKey);
    if (cached) {
      return JSON.parse(cached) as TodayHolidayResponse;
    }
  } catch {
    // Ignore storage read issues
  }

  if (!todayPromise) {
    todayPromise = fetch("/api/holidays/today")
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as TodayHolidayResponse;
        try {
          sessionStorage.setItem(dateKey, JSON.stringify(data));
        } catch {
          // Ignore storage quota issues
        }
        return data;
      })
      .catch(() => null)
      .finally(() => {
        todayPromise = null;
      });
  }

  return todayPromise;
}

/**
 * Fetches upcoming holiday countdown at most once per browser session per day.
 */
export async function getUpcomingHolidayCached(): Promise<UpcomingHolidayResponse | null> {
  if (typeof window === "undefined") return null;

  const dateKey = `vou_cache_holiday_upcoming_${getTodayDateKey()}`;
  try {
    const cached = sessionStorage.getItem(dateKey);
    if (cached) {
      return JSON.parse(cached) as UpcomingHolidayResponse;
    }
  } catch {
    // Ignore storage read issues
  }

  if (!upcomingPromise) {
    upcomingPromise = fetch("/api/holidays/upcoming")
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as UpcomingHolidayResponse;
        try {
          sessionStorage.setItem(dateKey, JSON.stringify(data));
        } catch {
          // Ignore storage quota issues
        }
        return data;
      })
      .catch(() => null)
      .finally(() => {
        upcomingPromise = null;
      });
  }

  return upcomingPromise;
}
