import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Container, EmptyState, PageHeading, Tag, type TagTone } from "@/components/ui";
import { hkDate, hkTime } from "@/lib/hk-time";
import { shortDayLabel } from "@/lib/slot-search";
import type { MyBooking } from "@/app/slots/[id]/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My bookings | Pickleball Slots HK", robots: { index: false } };

const BADGE: Record<MyBooking["status"], { label: string; tone: TagTone }> = {
  awaiting_payment: { label: "Pay now", tone: "warning" },
  payment_reported: { label: "Checking payment", tone: "info" },
  confirmed: { label: "Confirmed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "default" },
  expired: { label: "Expired", tone: "default" },
};

function Row({ b }: { b: MyBooking }) {
  const faded = b.status === "cancelled" || b.status === "expired";
  return (
    <Link href={`/bookings/${b.booking_id}`} className="group flex items-stretch overflow-hidden rounded-[10px] border border-ink/8 bg-white transition-colors hover:border-ink/40">
      <div className={`flex w-[78px] shrink-0 flex-col items-center justify-center border-r border-line px-1 py-3 text-center ${faded ? "bg-white" : "bg-surface"}`}>
        <p className="text-[11px] font-semibold text-muted">{shortDayLabel(hkDate(b.starts_at))}</p>
        <p className={`text-xl leading-tight font-bold tabular-nums ${faded ? "text-muted" : ""}`}>{hkTime(b.starts_at)}</p>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3 px-3.5 py-3">
        <div className="min-w-0 flex-1">
          <p className={`truncate font-semibold group-hover:underline group-hover:underline-offset-2 ${faded ? "text-muted" : ""}`}>{b.venue_name}</p>
          <p className="truncate text-[13px] text-muted">
            {hkTime(b.starts_at)}–{hkTime(b.ends_at)} · {b.court_name} · <span className="font-mono">{b.booking_code}</span>
          </p>
        </div>
        <Tag tone={BADGE[b.status].tone}>{BADGE[b.status].label}</Tag>
      </div>
    </Link>
  );
}

export default async function MyBookingsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/bookings");

  const { data } = await supabase.rpc("get_my_bookings");
  const all = (data ?? []) as MyBooking[];
  const now = Date.now();
  const upcoming = all
    .filter((b) => new Date(b.ends_at).getTime() > now && b.status !== "cancelled" && b.status !== "expired")
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = all.filter((b) => !upcoming.includes(b)).sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const showPast = view === "past";
  const list = showPast ? past : upcoming;
  const toPay = upcoming.filter((b) => b.status === "awaiting_payment");

  const tab = (label: string, href: string, selected: boolean, count: number) => (
    <Link
      href={href}
      aria-current={selected ? "page" : undefined}
      className={`-mb-px flex min-h-12 items-center gap-2 border-b-2 py-3 text-[15px] ${selected ? "border-ink font-semibold" : "border-transparent text-muted hover:text-ink"}`}
    >
      {label}
      <span className="rounded bg-surface px-1.5 py-px text-xs">{count}</span>
    </Link>
  );

  return (
    <main className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container narrow>
        <PageHeading eyebrow="Your account" title="My bookings" description="Tap a booking to see payment details or your booking code." />

        {toPay.length > 0 && !showPast && (
          <Link
            href={`/bookings/${toPay[0].booking_id}`}
            className="mb-5 flex items-center justify-between gap-3 rounded-md border border-l-[3px] border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn"
          >
            <span>
              <strong>{toPay.length === 1 ? "1 booking needs payment." : `${toPay.length} bookings need payment.`}</strong> Pay the venue within 1 hour or the slot is released.
            </span>
            <span aria-hidden className="font-semibold">→</span>
          </Link>
        )}

        <nav aria-label="Bookings" className="mb-5 flex gap-6 border-b border-line">
          {tab("Upcoming", "/bookings", !showPast, upcoming.length)}
          {tab("Past and cancelled", "/bookings?view=past", showPast, past.length)}
        </nav>

        {list.length === 0 ? (
          showPast ? (
            <EmptyState title="Nothing here yet">Bookings you&apos;ve played, cancelled or let expire will show here.</EmptyState>
          ) : (
            <EmptyState title="No upcoming bookings" action={{ href: "/slots", label: "Find a discounted slot" }}>
              Book a spare court at 20–40% off. It shows up here straight away.
            </EmptyState>
          )
        ) : (
          <div className="space-y-2.5">
            {list.map((b) => (
              <Row key={b.booking_id} b={b} />
            ))}
          </div>
        )}
      </Container>
    </main>
  );
}
