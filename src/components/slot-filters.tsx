"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

// Area / time / venue filters for the Find a slot page, modelled on HKPPT's league filters:
// inline selects on wide screens, a "Filters" button that opens a bottom sheet on phones.
// Filters live in the web address (?region=&time=&venue=), exactly as before.

type Option = { value: string; label: string; hint?: string };

type Props = {
  regions: Option[];
  times: Option[];
  venues: string[];
  current: { date: string | null; region: string | null; time: string | null; venue: string | null };
};

function hrefFor(v: Props["current"]) {
  const q = new URLSearchParams();
  for (const [k, val] of Object.entries(v)) if (val) q.set(k, val);
  const s = q.toString();
  return s ? `/slots?${s}` : "/slots";
}

const selectClass =
  "h-11 w-full appearance-none rounded-md border border-field bg-white pr-9 pl-3 text-[15px] text-ink outline-none hover:border-ink focus:border-2 focus:border-ink";

// Native select (best on phones) with our own chevron.
function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative block">
      <select {...props} />
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-2.5 h-[18px] w-[18px] -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path d="m7 10 5 5 5-5" />
      </svg>
    </span>
  );
}

export function SlotFilters({ regions, times, venues, current }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(current);

  useEffect(() => setDraft(current), [current]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (next: Props["current"]) => start(() => router.push(hrefFor(next), { scroll: false }));
  const count = [current.region, current.time, current.venue].filter(Boolean).length;
  const summary =
    [
      regions.find((r) => r.value === current.region)?.label,
      times.find((t) => t.value === current.time)?.label,
      current.venue,
    ]
      .filter(Boolean)
      .join(" · ") || "All areas · Any time · All venues";
  const venueOptions = current.venue && !venues.includes(current.venue) ? [current.venue, ...venues] : venues;

  return (
    <div aria-busy={pending}>
      {/* Wide screens: three selects in a row */}
      <div className="hidden gap-3 sm:grid sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Area</span>
          <Select className={selectClass} value={current.region ?? ""} onChange={(e) => go({ ...current, region: e.target.value || null })}>
            <option value="">All areas</option>
            {regions.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Time of day</span>
          <Select className={selectClass} value={current.time ?? ""} onChange={(e) => go({ ...current, time: e.target.value || null })}>
            <option value="">Any time</option>
            {times.map((t) => (
              <option key={t.value} value={t.value}>{t.label} ({t.hint})</option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Venue</span>
          <Select className={selectClass} value={current.venue ?? ""} onChange={(e) => go({ ...current, venue: e.target.value || null })}>
            <option value="">All venues</option>
            {venueOptions.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </Select>
        </label>
      </div>

      {/* Phones: one button that opens the filter sheet */}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex min-h-14 w-full items-center gap-2.5 rounded-[10px] border border-line bg-white px-3.5 py-3 text-left sm:hidden"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-tint">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
            <path d="M4 7h10m4 0h2M4 17h4m4 0h8M14 4v6M8 14v6" />
          </svg>
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <strong className="flex items-center gap-2 text-sm leading-tight font-bold">
            Filters
            {count > 0 && <em className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs not-italic">{count}</em>}
          </strong>
          <small className="truncate text-xs font-medium text-muted">{summary}</small>
        </span>
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 sm:hidden" role="dialog" aria-modal="true" aria-labelledby="filter-title">
          <button type="button" aria-label="Close filters" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-xl bg-white px-5 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <span aria-hidden className="mx-auto mb-4 h-1 w-9 rounded-full bg-line" />
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="mb-1 text-[13px] font-medium text-muted">Find a slot</p>
                <h2 id="filter-title" className="text-[26px] leading-tight font-bold tracking-[-0.025em]">Filters</h2>
              </div>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, region: null, time: null, venue: null })}
                className="min-h-10 rounded-md px-2 text-sm font-semibold text-muted underline underline-offset-4"
              >
                Clear all
              </button>
            </div>
            <div className="-mx-5 overflow-y-auto px-5 pb-2">
              <fieldset className="mb-6">
                <legend className="mb-2 text-sm text-muted">Area</legend>
                <div className="flex flex-wrap gap-2">
                  {[{ value: "", label: "All areas" }, ...regions].map((r) => (
                    <Choice key={r.value} selected={(draft.region ?? "") === r.value} onClick={() => setDraft({ ...draft, region: r.value || null })}>
                      {r.label}
                    </Choice>
                  ))}
                </div>
              </fieldset>
              <fieldset className="mb-6">
                <legend className="mb-2 text-sm text-muted">Time of day</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[{ value: "", label: "Any time", hint: "All day" }, ...times].map((t) => (
                    <Choice key={t.value} selected={(draft.time ?? "") === t.value} onClick={() => setDraft({ ...draft, time: t.value || null })}>
                      <span className="block">{t.label}</span>
                      <span className="block text-xs font-normal text-muted">{t.hint}</span>
                    </Choice>
                  ))}
                </div>
              </fieldset>
              <label className="mb-2 block">
                <span className="mb-2 block text-sm text-muted">Venue</span>
                <Select className={`${selectClass} h-12 text-base`} value={draft.venue ?? ""} onChange={(e) => setDraft({ ...draft, venue: e.target.value || null })}>
                  <option value="">All venues</option>
                  {venueOptions.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </Select>
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                go(draft);
              }}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-md bg-accent text-[15px] font-semibold text-ink hover:bg-accent-hover"
            >
              Show slots
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-11 rounded-md border px-3.5 py-2 text-left text-sm font-semibold transition-colors ${
        selected ? "border-ink bg-accent-soft text-ink" : "border-field bg-white text-ink hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}
