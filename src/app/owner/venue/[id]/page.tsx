import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { BackLink, Container, PageHeading, Tag, WarningBox, cardClass, smallButtonClass } from "@/components/ui";
import { addDays, dayParts, formatDay, hkDate, hkDayStart, hkTime, isDateString, todayHK } from "@/lib/hk-time";
import { whatsappUrl } from "@/lib/venue-links";
import { cancelSlot } from "./actions";
import { SlotForm } from "./slot-form";
import { CancelSlotButton } from "./cancel-button";
import { CourtUnavailableButton, PaymentButtons } from "./payment-buttons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage slots | Pickleball Slots HK", robots: { index: false } };

const DAYS_SHOWN = 14;

type Booking = {
  id: string;
  status: "awaiting_payment" | "payment_reported" | "confirmed" | "cancelled" | "expired";
  payment_due_at: string | null;
  refund_due: boolean;
  booking_code: string;
  player_name: string;
  player_phone: string;
};
type Slot = {
  id: string;
  court_id: string;
  starts_at: string;
  ends_at: string;
  normal_price: number;
  discounted_price: number;
  discount_pct: number;
  discount_rate: number | null;
  status: "open" | "cancelled";
  bookings: Booking[];
};

// A booking holds the slot while it's paid, being checked, or still within its payment deadline.
function isLive(b: Booking) {
  if (b.status === "confirmed" || b.status === "payment_reported") return true;
  return b.status === "awaiting_payment" && !!b.payment_due_at && new Date(b.payment_due_at).getTime() >= Date.now();
}

export default async function VenueSlotsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { id } = await params;
  const { date: dateParam } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/owner/login?next=/owner/venue/${id}`);

  const { data: admin } = await supabase
    .from("venue_admins")
    .select("venue:venues(id, name, district, status)")
    .eq("user_id", user.id)
    .eq("venue_id", id)
    .maybeSingle();
  const venue = admin?.venue as unknown as { id: string; name: string; district: string; status: string } | null;
  if (!venue) notFound();

  const today = todayHK();
  const lastDay = addDays(today, DAYS_SHOWN - 1);
  const date = isDateString(dateParam) && dateParam >= today && dateParam <= lastDay ? dateParam : today;
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, i));

  const [{ data: courtRows }, { data: ruleRows }] = await Promise.all([
    supabase.from("courts").select("id, name").eq("venue_id", id).order("name"),
    supabase.from("venue_price_rules").select("days, start_time, end_time, price_per_hour").eq("venue_id", id),
  ]);
  const rules = (ruleRows ?? []).map((r) => ({ ...r, price_per_hour: Number(r.price_per_hour) }));
  const courts = courtRows ?? [];
  const courtIds = courts.map((c) => c.id);

  const { data: slotRows } = courtIds.length
    ? await supabase
        .from("slots")
        .select(
          "id, court_id, starts_at, ends_at, normal_price, discounted_price, discount_pct, discount_rate, status, bookings(id, status, payment_due_at, refund_due, booking_code, player_name, player_phone)",
        )
        .in("court_id", courtIds)
        .gte("starts_at", hkDayStart(today))
        .lt("starts_at", hkDayStart(addDays(lastDay, 1)))
        .order("starts_at")
    : { data: [] };
  const slots = (slotRows ?? []) as Slot[];

  const perDay = new Map<string, { open: number; booked: number }>();
  for (const s of slots) {
    if (s.status !== "open") continue;
    const d = hkDate(s.starts_at);
    const c = perDay.get(d) ?? { open: 0, booked: 0 };
    if (s.bookings.some(isLive)) c.booked++;
    else c.open++;
    perDay.set(d, c);
  }
  const daySlots = slots.filter((s) => hkDate(s.starts_at) === date);
  const lastEnd = daySlots.filter((s) => s.status === "open").at(-1)?.ends_at;
  const suggestedStart = lastEnd && hkDate(lastEnd) === date ? hkTime(lastEnd) : "18:00";

  // Bookings that need the owner to do something, across the next 14 days.
  const attention = slots
    .filter((s) => s.status === "open")
    .flatMap((s) => s.bookings.filter(isLive).filter((b) => b.status !== "confirmed").map((b) => ({ slot: s, b })));

  if (venue.status !== "approved") {
    return (
      <main className="pt-6 pb-16 sm:pt-10">
        <Container narrow>
          <BackLink href="/owner">My venue</BackLink>
          <PageHeading eyebrow="Manage slots" title={venue.name} />
          <WarningBox>You can post slots once your venue is approved.</WarningBox>
        </Container>
      </main>
    );
  }

  const dayChip = (active: boolean) =>
    `flex w-[58px] shrink-0 flex-col items-center rounded-md border py-2 transition-colors ${active ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`;

  return (
    <main className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container>
        <BackLink href="/owner">My venue</BackLink>
        <PageHeading
          eyebrow="Manage slots"
          title={venue.name}
          action={
            <Link href={`/owner/venue/${id}/setup`} className={smallButtonClass}>
              Venue setup
            </Link>
          }
        />

        <div className="mb-6 space-y-3">
          {rules.length === 0 && (
            <Link href={`/owner/venue/${id}/setup`} className="block rounded-md border border-l-[3px] border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn">
              <strong>Finish setting up:</strong> add your courts and original prices so slots are priced automatically →
            </Link>
          )}
          {attention.length > 0 && (
            <div className="rounded-md border border-l-[3px] border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn">
              <strong>
                {attention.length === 1 ? "1 booking needs your attention" : `${attention.length} bookings need your attention`}
              </strong>
              <ul className="mt-1.5 space-y-1">
                {attention.map(({ slot: s, b }) => (
                  <li key={b.id}>
                    <Link href={`/owner/venue/${id}?date=${hkDate(s.starts_at)}#slot-${s.id}`} scroll={false} className="underline underline-offset-4">
                      {hkDate(s.starts_at) === today ? "Today" : formatDay(hkDate(s.starts_at))} {hkTime(s.starts_at)}, {b.player_name}:{" "}
                      {b.status === "payment_reported" ? "says they've paid, please check" : "waiting for payment"}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8">
          <div className="min-w-0">
            {/* Day picker */}
            <nav aria-label="Choose a day" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
              {days.map((d) => {
                const p = dayParts(d);
                const c = perDay.get(d);
                const active = d === date;
                return (
                  <Link key={d} href={`/owner/venue/${id}?date=${d}`} scroll={false} aria-current={active ? "date" : undefined} className={dayChip(active)}>
                    <span className={`text-[11px] font-medium ${active ? "text-white/70" : "text-muted"}`}>{d === today ? "Today" : p.weekday}</span>
                    <span className={`text-xl leading-tight font-bold tabular-nums ${active ? "text-accent" : ""}`}>{p.day}</span>
                    <span className="mt-0.5 flex h-2 gap-0.5">
                      {c?.open ? <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-white" : "bg-ink/40"}`} /> : null}
                      {c?.booked ? <span className="h-1.5 w-1.5 rounded-full bg-warn-line" /> : null}
                    </span>
                  </Link>
                );
              })}
            </nav>
            <p className="mt-2 flex gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ink/40" /> open slots</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-warn-line" /> booked</span>
            </p>

            {/* The day's slots, by court */}
            <section className="mt-6 space-y-4" aria-labelledby="day-heading">
              <div className="flex items-center justify-between gap-3">
                <h2 id="day-heading" className="text-lg font-bold tracking-[-0.02em]">{date === today ? "Today" : formatDay(date)}</h2>
                {courts.length > 0 && (
                  <a href="#add-slot" className="inline-flex min-h-9 items-center rounded-md bg-accent px-3 text-[13px] font-semibold hover:bg-accent-hover lg:hidden">
                    + Add a slot
                  </a>
                )}
              </div>
              {daySlots.length === 0 && (
                <p className="rounded-md border border-line bg-white px-6 py-8 text-center text-sm text-muted">No slots on this day yet. Add one below.</p>
              )}
              {courts
                .filter((c) => daySlots.some((s) => s.court_id === c.id))
                .map((court) => (
                  <div key={court.id} className="space-y-2.5">
                    {courts.length > 1 && <h3 className="section-label">{court.name}</h3>}
                    {daySlots
                      .filter((s) => s.court_id === court.id)
                      .map((s) => {
                        const booking = s.bookings.find(isLive);
                        const paid = booking?.status === "confirmed";
                        const cancelled = s.status === "cancelled";
                        const refund = s.bookings.some((x) => x.refund_due);
                        return (
                          <div
                            key={s.id}
                            id={`slot-${s.id}`}
                            className={`scroll-mt-24 rounded-[10px] border p-4 ${
                              cancelled
                                ? refund
                                  ? "border-danger/40 bg-white"
                                  : "border-line bg-white opacity-60"
                                : booking && !paid
                                  ? "border-warn-line bg-warn-soft/60"
                                  : paid
                                    ? "border-ink/20 bg-accent-soft"
                                    : "border-ink/8 bg-white"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-lg leading-tight font-bold tabular-nums">
                                  {hkTime(s.starts_at)}–{hkTime(s.ends_at)}
                                </p>
                                <p className="mt-1 text-sm">
                                  <span className="font-semibold">HK${Number(s.discounted_price)}</span>{" "}
                                  <span className="text-muted line-through">HK${Number(s.normal_price)}</span>{" "}
                                  <span className="text-muted">· {s.discount_rate ?? Number(s.discount_pct)}% off</span>
                                </p>
                              </div>
                              <Tag tone={cancelled ? "default" : !booking ? "info" : paid ? "success" : "warning"}>
                                {cancelled
                                  ? "Cancelled"
                                  : !booking
                                    ? "Open"
                                    : paid
                                      ? "Paid ✓"
                                      : booking.status === "payment_reported"
                                        ? "Says paid: check"
                                        : `Awaiting payment (until ${hkTime(booking.payment_due_at!)})`}
                              </Tag>
                            </div>
                            {booking && !cancelled && (
                              <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/10 pt-3 text-sm">
                                <div className="min-w-0">
                                  <p className="truncate font-semibold">{booking.player_name}</p>
                                  <p className="text-xs text-muted">
                                    Code <span className="font-mono">{booking.booking_code}</span>
                                  </p>
                                </div>
                                <a href={whatsappUrl(booking.player_phone)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                                  WhatsApp player
                                </a>
                              </div>
                            )}
                            {cancelled &&
                              s.bookings
                                .filter((x) => x.refund_due)
                                .map((x) => (
                                  <p key={x.id} className="mt-3 rounded-md border border-l-[3px] border-line border-l-danger bg-white px-3 py-2 text-xs font-semibold text-danger">
                                    Refund due: please refund {x.player_name} in full (code {x.booking_code}).
                                  </p>
                                ))}
                            {!cancelled && !booking && new Date(s.starts_at).getTime() - Date.now() < 30 * 60000 && (
                              <p className="mt-1 text-xs text-muted">Booking closed (30 minutes before start).</p>
                            )}
                            {!cancelled && !booking && (
                              <form action={cancelSlot} className="mt-3 flex justify-end">
                                <input type="hidden" name="venue_id" value={id} />
                                <input type="hidden" name="slot_id" value={s.id} />
                                <CancelSlotButton booked={false} />
                              </form>
                            )}
                            {!cancelled && booking && !paid && (
                              <PaymentButtons venueId={id} bookingId={booking.id} code={booking.booking_code} reported={booking.status === "payment_reported"} />
                            )}
                            {!cancelled && booking && (
                              <CourtUnavailableButton venueId={id} bookingId={booking.id} paid={paid || booking.status === "payment_reported"} />
                            )}
                            {!cancelled && booking && (
                              <p className="mt-1 text-right text-xs text-muted">
                                {paid
                                  ? "Paid and locked: it can't be cancelled or reposted."
                                  : booking.status === "payment_reported"
                                    ? "The payment timer has stopped while you check."
                                    : "Booked slots can't be cancelled. If unpaid by the deadline, it reopens automatically."}
                              </p>
                            )}
                          </div>
                        );
                      })}
                  </div>
                ))}
            </section>
          </div>

          {/* Add a slot */}
          <section id="add-slot" className={`${cardClass} scroll-mt-24 p-5 sm:p-6 lg:sticky lg:top-[100px]`}>
            <h2 className="mb-4 text-lg font-bold tracking-[-0.02em]">Add a slot</h2>
            {courts.length === 0 ? (
              <p className="text-sm text-muted">
                Add a court first in{" "}
                <Link href={`/owner/venue/${id}/setup`} className="font-semibold text-ink underline underline-offset-4">
                  Venue setup
                </Link>
                .
              </p>
            ) : (
              <SlotForm
                key={date}
                venueId={id}
                date={date}
                dateLabel={date === today ? `today, ${formatDay(date)}` : formatDay(date)}
                courts={courts}
                rules={rules}
                suggestedStart={suggestedStart}
              />
            )}
          </section>
        </div>
      </Container>
    </main>
  );
}
