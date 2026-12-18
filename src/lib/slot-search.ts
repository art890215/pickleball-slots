import { createClient } from "@/lib/supabase/server";
import { addDays, formatDay, isDateString, todayHK } from "@/lib/hk-time";

// Player-side slot search: shared by the home page and the Find a slot page.
// The search itself is the same database function as before (search_available_slots);
// the venue filter is applied to its results.

export const REGIONS = ["Hong Kong Island", "Kowloon", "New Territories"] as const;
export const TIMES = [
  { key: "morning", label: "Morning", hint: "6am–12pm", from: "06:00", to: "12:00" },
  { key: "afternoon", label: "Afternoon", hint: "12–6pm", from: "12:00", to: "18:00" },
  { key: "evening", label: "Evening", hint: "6pm–midnight", from: "18:00", to: "23:59" },
  { key: "late", label: "Late night", hint: "12–6am", from: "00:00", to: "06:00" },
] as const;
export const DAYS_SHOWN = 14;

export type Slot = {
  slot_id: string;
  starts_at: string;
  ends_at: string;
  normal_price: number;
  discounted_price: number;
  discount_rate: number | null;
  discount_pct: number;
  court_name: string;
  venue_name: string;
  district: string;
  region: string;
};

export type SlotFilters = {
  date: string | null;
  region: (typeof REGIONS)[number] | null;
  time: (typeof TIMES)[number] | null;
  venue: string | null;
};

export type SearchParams = { date?: string; region?: string; time?: string; venue?: string };

export function parseFilters(sp: SearchParams): SlotFilters {
  const today = todayHK();
  const lastDay = addDays(today, DAYS_SHOWN - 1);
  return {
    date: isDateString(sp.date) && sp.date >= today && sp.date <= lastDay ? sp.date : null,
    region: REGIONS.find((r) => r === sp.region) ?? null,
    time: TIMES.find((t) => t.key === sp.time) ?? null,
    venue: sp.venue?.trim() ? sp.venue.trim().slice(0, 120) : null,
  };
}

export async function searchSlots(f: SlotFilters) {
  const today = todayHK();
  const lastDay = addDays(today, DAYS_SHOWN - 1);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_available_slots", {
    p_region: f.region,
    p_from_date: f.date ?? today,
    p_to_date: f.date ?? lastDay,
    p_from_time: f.time?.from ?? null,
    p_to_time: f.time?.to ?? null,
  });
  const all = (data ?? []) as Slot[];
  // Venues that have slots for the other filters, so the venue list never offers a dead end.
  const venues = [...new Set(all.map((s) => s.venue_name))].sort((a, b) => a.localeCompare(b));
  const slots = f.venue ? all.filter((s) => s.venue_name === f.venue) : all;
  return { slots, venues, error };
}

export function filtersHref(f: SlotFilters, patch: Partial<Record<keyof SearchParams, string | null>> = {}) {
  const merged: Record<string, string | null | undefined> = {
    date: f.date,
    region: f.region,
    time: f.time?.key,
    venue: f.venue,
    ...patch,
  };
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/slots?${s}` : "/slots";
}

export function dayLabel(date: string) {
  const today = todayHK();
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return formatDay(date);
}

export function slotRate(s: Pick<Slot, "discount_rate" | "discount_pct">) {
  return s.discount_rate ?? Math.round(Number(s.discount_pct));
}

// Short day for small spaces: "Today", "Tmrw", "Sat 20".
export function shortDayLabel(date: string) {
  const today = todayHK();
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tmrw";
  return formatDay(date).split(" ").slice(0, 2).join(" ");
}
