import Link from "next/link";
import { hkTime, hoursBetween } from "@/lib/hk-time";
import { slotRate, type Slot } from "@/lib/slot-search";

function hoursLabel(h: number) {
  return `${h % 1 ? h.toFixed(1) : h} hr`;
}

// One bookable slot in a list. The whole card opens the slot.
export function SlotCard({ s, showDay }: { s: Slot; showDay?: string }) {
  const rate = slotRate(s);
  return (
    <Link
      href={`/slots/${s.slot_id}`}
      className="group flex items-stretch overflow-hidden rounded-[10px] border border-ink/8 bg-white transition-colors hover:border-ink/40"
    >
      <div className="flex w-[78px] shrink-0 flex-col items-center justify-center border-r border-line bg-surface px-1 py-3 text-center">
        {showDay && <p className="mb-0.5 text-[11px] font-semibold text-muted">{showDay}</p>}
        <p className="text-[21px] leading-none font-bold tracking-[-0.02em] tabular-nums">{hkTime(s.starts_at)}</p>
        <p className="mt-1.5 text-xs text-muted">{hoursLabel(hoursBetween(s.starts_at, s.ends_at))}</p>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3 px-3.5 py-3">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[15px] leading-snug font-semibold group-hover:underline group-hover:underline-offset-2">{s.venue_name}</p>
          <p className="mt-0.5 truncate text-[13px] text-muted">
            {s.court_name} · {s.district}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg leading-none font-bold tracking-[-0.02em]">HK${Number(s.discounted_price)}</p>
          <p className="mt-1.5 flex items-center justify-end gap-1.5 text-xs">
            <span className="text-muted line-through">${Number(s.normal_price)}</span>
            <span className="rounded bg-accent px-1.5 py-px font-bold text-ink">−{rate}%</span>
          </p>
        </div>
      </div>
    </Link>
  );
}
