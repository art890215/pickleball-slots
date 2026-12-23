import Link from "next/link";
import type { Metadata } from "next";
import { Container, EmptyState, ErrorBox, PageHeading } from "@/components/ui";
import { SlotCard } from "@/components/slot-card";
import { SlotFilters } from "@/components/slot-filters";
import { addDays, dayParts, hkDate, todayHK } from "@/lib/hk-time";
import { DAYS_SHOWN, REGIONS, TIMES, dayLabel, filtersHref, parseFilters, searchSlots, type SearchParams, type Slot } from "@/lib/slot-search";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Find a discounted court | Pickleball Slots HK" };

export default async function SlotsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const f = parseFilters(await searchParams);
  const { slots, venues, error } = await searchSlots(f);
  const today = todayHK();

  const byDay = new Map<string, Slot[]>();
  for (const s of slots) {
    const d = hkDate(s.starts_at);
    byDay.set(d, [...(byDay.get(d) ?? []), s]);
  }

  const active = [
    f.region && { label: f.region, href: filtersHref(f, { region: null }) },
    f.time && { label: `${f.time.label} (${f.time.hint})`, href: filtersHref(f, { time: null }) },
    f.venue && { label: f.venue, href: filtersHref(f, { venue: null }) },
  ].filter(Boolean) as { label: string; href: string }[];

  const dayChip = (selected: boolean) =>
    `flex w-[58px] shrink-0 flex-col items-center justify-center rounded-md border py-2 transition-colors ${
      selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"
    }`;

  return (
    <main className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container>
        <PageHeading
          eyebrow="Discounted court slots · next 14 days"
          title="Find a court"
          description="Spare court time at private venues across Hong Kong, 20–40% off. Book here, then pay the venue by FPS or PayMe."
        />

        <div className="space-y-4 border-b border-line pb-5">
          <nav aria-label="Day" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-8 sm:px-8">
            <Link href={filtersHref(f, { date: null })} scroll={false} aria-current={!f.date ? "date" : undefined} className={dayChip(!f.date)}>
              <span className={`text-[11px] font-medium ${!f.date ? "text-white/70" : "text-muted"}`}>Any</span>
              <span className={`text-[15px] leading-tight font-bold ${!f.date ? "text-accent" : ""}`}>day</span>
            </Link>
            {Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, i)).map((d) => {
              const p = dayParts(d);
              const selected = d === f.date;
              return (
                <Link key={d} href={filtersHref(f, { date: d })} scroll={false} aria-current={selected ? "date" : undefined} className={dayChip(selected)}>
                  <span className={`text-[11px] font-medium ${selected ? "text-white/70" : "text-muted"}`}>{d === today ? "Today" : p.weekday}</span>
                  <span className={`text-xl leading-tight font-bold tabular-nums ${selected ? "text-accent" : ""}`}>{p.day}</span>
                </Link>
              );
            })}
          </nav>

          <SlotFilters
            regions={REGIONS.map((r) => ({ value: r, label: r }))}
            times={TIMES.map((t) => ({ value: t.key, label: t.label, hint: t.hint }))}
            venues={venues}
            current={{ date: f.date, region: f.region, time: f.time?.key ?? null, venue: f.venue }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 py-5" role="status">
          <p className="mr-1 text-muted">
            <strong className="text-ink">
              {slots.length} slot{slots.length === 1 ? "" : "s"}
            </strong>{" "}
            · {f.date ? dayLabel(f.date) : "next 14 days"}
          </p>
          {active.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              scroll={false}
              aria-label={`Remove filter: ${a.label}`}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line bg-white py-1 pr-2 pl-3 text-[13px] font-medium hover:border-ink"
            >
              {a.label}
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </Link>
          ))}
          {active.length > 1 && (
            <Link href={filtersHref(f, { region: null, time: null, venue: null })} scroll={false} className="text-[13px] font-semibold text-muted underline underline-offset-4 hover:text-ink">
              Clear all
            </Link>
          )}
        </div>

        {error && <ErrorBox message={`Couldn't load slots: ${error.message}`} />}

        {slots.length === 0 && !error && (
          <EmptyState
            title="No slots match"
            action={active.length || f.date ? { href: "/slots", label: "Show all slots" } : { href: "/courts", label: "Browse all courts" }}
          >
            {active.length || f.date
              ? "Try another day, area or time. Venues post new slots every day."
              : "No venue has posted a slot yet. Check back soon: venues post spare court time every day."}
          </EmptyState>
        )}

        <div className="space-y-8">
          {[...byDay.entries()].map(([d, list]) => (
            <section key={d} aria-labelledby={`day-${d}`}>
              <h2 id={`day-${d}`} className="mb-3 flex items-baseline gap-2 text-lg font-bold tracking-[-0.02em]">
                {dayLabel(d)}
                {d !== today && d !== addDays(today, 1) ? null : <span className="text-sm font-normal text-muted">{dayParts(d).weekday} {dayParts(d).day} {dayParts(d).month}</span>}
                <span className="ml-auto text-sm font-normal text-muted">
                  {list.length} slot{list.length === 1 ? "" : "s"}
                </span>
              </h2>
              <div className="grid gap-2.5 md:grid-cols-2">
                {list.map((s) => (
                  <SlotCard key={s.slot_id} s={s} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </Container>
    </main>
  );
}
