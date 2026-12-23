"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { addSlot } from "./actions";
import { ErrorBox, NoticeBox, buttonClass, inputClass } from "@/components/ui";
import { DISCOUNT_RATES, discountedPrice, slotPrice, type PriceRule } from "@/lib/pricing";

type Court = { id: string; name: string };

const DURATIONS = [
  { label: "1 hr", minutes: 60 },
  { label: "1.5 hr", minutes: 90 },
  { label: "2 hr", minutes: 120 },
];

const START_TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

function endTime(start: string, minutes: number) {
  const [h, m] = start.split(":").map(Number);
  const total = (h * 60 + m + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

const chip = (active: boolean) =>
  `min-h-11 rounded-md border px-3 py-2 text-sm font-semibold transition-colors ${active ? "border-ink bg-accent-soft text-ink" : "border-field bg-white hover:border-ink"}`;

export function SlotForm({
  venueId,
  date,
  dateLabel,
  courts,
  rules,
  suggestedStart,
}: {
  venueId: string;
  date: string;
  dateLabel: string;
  courts: Court[];
  rules: PriceRule[];
  suggestedStart: string;
}) {
  const [state, action, pending] = useActionState(addSlot, undefined);
  const [courtId, setCourtId] = useState(courts[0]?.id ?? "");
  const [start, setStart] = useState(suggestedStart);
  const [duration, setDuration] = useState(60);
  const [rate, setRate] = useState<number | null>(null);
  const [override, setOverride] = useState<string | null>(null);

  // After a successful add, move the start time on so the next slot is one tap away.
  useEffect(() => {
    if (state?.ok) {
      setStart((s) => endTime(s, duration));
      setOverride(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const listPrice = slotPrice(rules, date, start, duration);
  const normal = override !== null ? Number(override) : listPrice;
  const discounted = normal && rate ? discountedPrice(normal, rate) : null;
  const ready = !!courtId && !!normal && normal > 0 && rate !== null;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="venue_id" value={venueId} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="court_id" value={courtId} />
      <input type="hidden" name="duration_minutes" value={duration} />
      <input type="hidden" name="normal_price" value={normal ?? ""} />
      <input type="hidden" name="discount_rate" value={rate ?? ""} />

      <p className="text-sm text-muted">
        Adding to <strong className="text-ink">{dateLabel}</strong>
      </p>

      {courts.length > 1 && (
        <div>
          <p className="mb-2 text-sm font-semibold">Court</p>
          <div className="flex flex-wrap gap-2">
            {courts.map((c) => (
              <button type="button" key={c.id} onClick={() => setCourtId(c.id)} className={chip(courtId === c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">Start</span>
          <select value={start} onChange={(e) => { setStart(e.target.value); setOverride(null); }} name="start" className={inputClass}>
            {START_TIMES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <div>
          <span className="mb-2 block text-sm font-semibold">Ends</span>
          <p className="flex h-12 items-center rounded-md bg-surface px-3.5 text-base">
            {endTime(start, duration)}
            {endTime(start, duration) <= start && <span className="ml-1 text-xs text-muted">next day</span>}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        {DURATIONS.map((x) => (
          <button type="button" key={x.minutes} onClick={() => { setDuration(x.minutes); setOverride(null); }} className={chip(duration === x.minutes)}>
            {x.label}
          </button>
        ))}
      </div>

      {/* Original price */}
      <div className="rounded-md border border-line bg-surface p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-semibold">Original price</span>
          {override === null ? (
            <span className="text-lg font-semibold">{listPrice !== null ? `HK$${listPrice}` : "—"}</span>
          ) : (
            <div className="relative w-32">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted">HK$</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                autoFocus
                value={override}
                onChange={(e) => setOverride(e.target.value)}
                className="h-10 w-full rounded-md border border-field bg-white pr-2 pl-10 text-right text-base outline-none focus:border-2 focus:border-ink"
              />
            </div>
          )}
        </div>
        <p className="mt-1.5 text-xs text-muted">
          {override !== null ? (
            <>Custom price for this slot only (e.g. a public holiday). </>
          ) : listPrice !== null ? (
            <>From your price list. </>
          ) : rules.length ? (
            <>This time isn&apos;t in your price list. </>
          ) : (
            <>You haven&apos;t set a price list yet. </>
          )}
          {override === null ? (
            <button type="button" onClick={() => setOverride(listPrice ? String(listPrice) : "")} className="font-semibold text-ink underline underline-offset-2">
              {listPrice !== null ? "Change for this slot" : "Enter a price"}
            </button>
          ) : (
            <button type="button" onClick={() => setOverride(null)} className="font-semibold text-ink underline underline-offset-2">
              Use price list
            </button>
          )}
          {!rules.length && (
            <>
              {" · "}
              <Link href={`/owner/venue/${venueId}/setup`} className="font-semibold text-ink underline underline-offset-2">Set up price list</Link>
            </>
          )}
        </p>
      </div>

      {/* Discount */}
      <div>
        <p className="mb-2 text-sm font-semibold">Discount</p>
        <div className="grid grid-cols-5 gap-1.5">
          {DISCOUNT_RATES.map((r) => (
            <button type="button" key={r} onClick={() => setRate(r)} className={`${chip(rate === r)} px-0`} aria-pressed={rate === r}>
              {r}%
            </button>
          ))}
        </div>
      </div>

      {discounted !== null && normal && (
        <div className="flex items-center justify-between rounded-md border border-ink/20 bg-accent-soft px-3.5 py-3">
          <span className="text-sm font-semibold">Players pay</span>
          <span>
            <span className="text-xl font-bold">HK${discounted}</span>{" "}
            <span className="text-sm text-muted line-through">HK${normal}</span>
          </span>
        </div>
      )}

      <ErrorBox message={state?.error} />
      <NoticeBox message={state?.ok} />
      <button disabled={pending || !ready} className={buttonClass}>
        {pending ? "Posting…" : !normal ? "Enter the original price" : rate === null ? "Choose a discount" : "Post slot"}
      </button>
    </form>
  );
}
