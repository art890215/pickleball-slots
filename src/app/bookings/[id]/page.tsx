import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { CopyButton } from "@/components/copy-button";
import { VenueBadge } from "@/components/venue-badge";
import { BackLink, Container, InfoBox, SectionCard, Tag, cardClass, smallButtonClass, type TagTone } from "@/components/ui";
import { hkDate, hkTime } from "@/lib/hk-time";
import { dayLabel } from "@/lib/slot-search";
import { googleMapsUrl, whatsappUrl } from "@/lib/venue-links";
import type { MyBooking } from "@/app/slots/[id]/actions";
import { CancelButton, Countdown, PaidButton } from "./payment-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your booking | Pickleball Slots HK", robots: { index: false } };

const copyBtn = "inline-flex min-h-9 shrink-0 items-center rounded-md border border-field bg-white px-3 text-[13px] font-semibold hover:border-ink hover:bg-surface";

function PayRow({ label, value, copy = value }: { label: string; value: string; copy?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-[13px] text-muted">{label}</p>
        <p className="break-all text-lg font-semibold tabular-nums">{value}</p>
      </div>
      <CopyButton text={copy} label="Copy" className={copyBtn} />
    </div>
  );
}

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/bookings/${id}`);

  const { data } = await supabase.rpc("get_my_bookings", { p_booking_id: id });
  const b = (data as MyBooking[] | null)?.[0];
  if (!b) notFound();

  const live = b.status === "awaiting_payment" || b.status === "payment_reported" || b.status === "confirmed";
  const { data: payRows } = live ? await supabase.rpc("get_booking_payment", { p_booking_id: id }) : { data: null };
  const pay = (payRows as { fps_id: string | null; payme_id: string | null; account_name: string }[] | null)?.[0];
  const price = Number(b.discounted_price);

  const header: Record<MyBooking["status"], { title: string; note: string; tag: string; tone: TagTone }> = {
    awaiting_payment: { title: "Pay the venue to confirm", note: "Your slot is held while you pay.", tag: "Pay now", tone: "warning" },
    payment_reported: { title: "Waiting for the venue", note: "They're checking your payment.", tag: "Checking payment", tone: "info" },
    confirmed: { title: "You're booked", note: "Show your booking code at the front desk.", tag: "Confirmed", tone: "success" },
    cancelled: { title: "Booking cancelled", note: "This slot is no longer yours.", tag: "Cancelled", tone: "default" },
    expired: { title: "Booking expired", note: "Payment wasn't confirmed in time.", tag: "Expired", tone: "default" },
  };
  const h = header[b.status];

  return (
    <main className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container narrow>
        <BackLink href="/bookings">My bookings</BackLink>

        <div className="space-y-4">
          {/* Summary */}
          <section className="overflow-hidden rounded-xl bg-ink text-white">
            <div className="relative px-5 pt-5 pb-5 sm:px-7 sm:pt-7">
              <div aria-hidden className="pointer-events-none absolute -right-14 -bottom-24 hidden h-60 w-60 rounded-full border border-accent/25 sm:block" />
              <Tag tone={h.tone}>{h.tag}</Tag>
              <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-[-0.03em] text-white sm:text-[34px]">{h.title}</h1>
              <p className="mt-1 text-white/72">{h.note}</p>
            </div>
            <dl className="grid grid-cols-2 gap-px border-t border-white/15 bg-white/15 text-sm sm:grid-cols-4">
              {[
                ["When", `${dayLabel(hkDate(b.starts_at))}`],
                ["Time", `${hkTime(b.starts_at)}–${hkTime(b.ends_at)}`],
                ["Court", b.court_name],
                ["Booking code", b.booking_code],
              ].map(([k, v]) => (
                <div key={k} className="bg-ink px-5 py-3 sm:px-7">
                  <dt className="text-white/60">{k}</dt>
                  <dd className={`mt-0.5 font-semibold ${k === "Booking code" ? "font-mono tracking-wider text-accent" : "text-white"}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {b.status === "awaiting_payment" && pay && (
            <>
              <Countdown dueAt={b.payment_due_at} />
              <SectionCard title="Pay the venue" description="Open your banking or PayMe app and send the payment to these details.">
                <div className="-mt-1 divide-y divide-line">
                  <PayRow label="Amount" value={`HK$${price}`} copy={String(price)} />
                  {pay.fps_id && <PayRow label="FPS ID" value={pay.fps_id} />}
                  {pay.payme_id && <PayRow label="PayMe" value={pay.payme_id} />}
                  <div className="py-3">
                    <p className="text-[13px] text-muted">Account name (check it matches)</p>
                    <p className="font-semibold">{pay.account_name}</p>
                  </div>
                  <PayRow label="Reference: put this in the payment message" value={b.booking_code} />
                </div>
              </SectionCard>
              <PaidButton bookingId={id} />
              <CancelButton bookingId={id} />
            </>
          )}

          {b.status === "payment_reported" && (
            <InfoBox>
              <p>Thanks! We&apos;ve asked {b.venue_name} to confirm your HK${price} payment. You&apos;ll get an email when they do.</p>
              <p className="mt-2">Your slot is held while they check. Payments are non-refundable.</p>
            </InfoBox>
          )}

          {b.status === "confirmed" && (
            <section className="rounded-xl border-2 border-ink bg-accent-soft p-6 text-center">
              <p className="text-sm font-medium">Show this code at the venue</p>
              <p className="my-2 font-mono text-[44px] leading-none font-bold tracking-[0.18em]">{b.booking_code}</p>
              <p className="text-sm text-muted">Paid HK${price}. Non-refundable; if the venue cancels, they refund in full.</p>
            </section>
          )}

          {b.status === "cancelled" && (
            <section className={`${cardClass} p-5 text-sm`}>
              <p>
                {b.cancelled_by === "player"
                  ? "You cancelled this booking before paying."
                  : b.cancel_reason === "Court not available"
                    ? `Sorry: ${b.venue_name} told us this court isn't available, so the booking was cancelled.`
                  : b.cancel_reason === "Payment not received"
                    ? "The venue didn't receive your payment, so the booking was cancelled. If you did pay, please WhatsApp the venue with your booking code and payment screenshot."
                    : "The venue had to cancel this slot."}
              </p>
              {b.refund_due && <p className="mt-2 font-semibold">You paid for this booking, so the venue will refund you in full.</p>}
              <Link href="/slots" className={`${smallButtonClass} mt-4`}>Find another slot</Link>
            </section>
          )}

          {b.status === "expired" && (
            <section className={`${cardClass} p-5 text-sm`}>
              <p>Payment wasn&apos;t confirmed in time, so the slot was released.</p>
              <Link href="/slots" className={`${smallButtonClass} mt-4`}>Find another slot</Link>
            </section>
          )}

          {/* Venue */}
          <section className={`${cardClass} p-5`}>
            <div className="flex items-center gap-3.5">
              <VenueBadge name={b.venue_name} size={44} />
              <div className="min-w-0">
                <p className="font-bold leading-snug">{b.venue_name}</p>
                <p className="text-sm text-muted">{b.address}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={googleMapsUrl(b.venue_name, b.address)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>Open in Maps ↗</a>
              {b.venue_whatsapp && (
                <a href={whatsappUrl(b.venue_whatsapp, `Hi, about my booking ${b.booking_code}`)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                  WhatsApp venue
                </a>
              )}
            </div>
          </section>
        </div>
      </Container>
    </main>
  );
}
