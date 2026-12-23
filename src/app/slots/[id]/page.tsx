import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { VenueBadge } from "@/components/venue-badge";
import { BackLink, Container, InfoBox, buttonClass, cardClass, secondaryButtonClass, smallButtonClass } from "@/components/ui";
import { hkDate, hkTime, hoursBetween } from "@/lib/hk-time";
import { dayLabel } from "@/lib/slot-search";
import { googleMapsUrl, instagramUrl, whatsappUrl } from "@/lib/venue-links";
import { BookForm } from "./book-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Book a slot | Pickleball Slots HK" };

type PublicSlot = {
  slot_id: string;
  starts_at: string;
  ends_at: string;
  normal_price: number;
  discounted_price: number;
  discount_rate: number | null;
  discount_pct: number;
  court_name: string;
  venue_name: string;
  address: string;
  district: string;
  region: string;
  venue_whatsapp: string | null;
  venue_instagram: string | null;
  opening_hours: string | null;
  is_available: boolean;
};

export default async function SlotPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_slot", { p_slot_id: id });
  const slot = (data as PublicSlot[] | null)?.[0];
  if (!slot) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("full_name, phone").eq("id", user.id).single()
    : { data: null };

  const price = Number(slot.discounted_price);
  const normal = Number(slot.normal_price);
  const rate = slot.discount_rate ?? Math.round(Number(slot.discount_pct));
  const hours = hoursBetween(slot.starts_at, slot.ends_at);
  const closingSoon = new Date(slot.starts_at).getTime() - Date.now() < 30 * 60000;
  const day = dayLabel(hkDate(slot.starts_at));

  const booking = !slot.is_available ? (
    <div className={`${cardClass} p-6 text-center`}>
      <p className="text-base font-semibold">{closingSoon ? "Booking has closed for this slot" : "This slot has just been taken"}</p>
      {closingSoon && <p className="mt-1 text-sm text-muted">Slots can be booked until 30 minutes before they start.</p>}
      <Link href="/slots" className={`${buttonClass} mt-4`}>
        See other slots
      </Link>
    </div>
  ) : !user ? (
    <div className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="text-lg font-bold tracking-[-0.02em]">Book this slot</h2>
      <p className="mt-1 text-sm text-muted">Log in or create a free account to book. Your booking code is emailed to you.</p>
      <div className="mt-4 space-y-2.5">
        <Link href={`/signup?next=/slots/${id}`} className={buttonClass}>
          Create an account to book
        </Link>
        <Link href={`/login?next=/slots/${id}`} className={secondaryButtonClass}>
          I already have an account
        </Link>
      </div>
    </div>
  ) : (
    <div className={`${cardClass} p-5 sm:p-6`}>
      <h2 className="mb-4 text-lg font-bold tracking-[-0.02em]">Book this slot</h2>
      <BookForm slotId={id} price={price} defaultName={profile?.full_name ?? ""} defaultPhone={profile?.phone ?? ""} />
    </div>
  );

  return (
    <main className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container>
        <BackLink href="/slots">All slots</BackLink>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
          <div className="space-y-5">
            {/* Time and price */}
            <section className="overflow-hidden rounded-xl bg-ink text-white">
              <div className="relative px-5 pt-6 pb-5 sm:px-8 sm:pt-8">
                <div aria-hidden className="pointer-events-none absolute -right-14 -bottom-24 hidden h-64 w-64 rounded-full border border-accent/25 sm:block" />
                <p className="text-[15px] text-white/60">
                  {day} · {slot.court_name}
                </p>
                <h1 className="mt-1.5 text-[44px] leading-none font-extrabold tracking-[-0.02em] text-white tabular-nums sm:text-[60px]">
                  {hkTime(slot.starts_at)}–{hkTime(slot.ends_at)}
                </h1>
                <p className="mt-2 text-white/72">
                  {hours % 1 ? hours.toFixed(1) : hours} hour{hours === 1 ? "" : "s"} at {slot.venue_name}
                </p>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-3 border-t border-white/20 px-5 py-4 sm:px-8">
                <div>
                  <p className="text-sm text-white/60">You pay the venue</p>
                  <p className="text-[32px] leading-tight font-bold tracking-[-0.02em] text-accent">HK${price}</p>
                </div>
                <p className="text-right text-sm text-white/72">
                  Usually <span className="line-through">HK${normal}</span>
                  <span className="ml-2 inline-block rounded bg-accent px-2 py-0.5 text-sm font-bold text-ink">{rate}% off</span>
                  <span className="mt-1 block text-white/60">You save HK${normal - price}</span>
                </p>
              </div>
            </section>

            {/* On phones the booking card comes straight after the price */}
            <div className="lg:hidden">{booking}</div>

            {/* Venue */}
            <section className={`${cardClass} p-5 sm:p-6`}>
              <p className="section-label">Venue</p>
              <div className="mt-3 flex gap-3.5">
                <VenueBadge name={slot.venue_name} size={48} />
                <div className="min-w-0">
                  <h2 className="text-lg leading-snug font-bold tracking-[-0.02em]">{slot.venue_name}</h2>
                  <p className="mt-0.5 text-sm text-muted">
                    {slot.district} · {slot.region}
                  </p>
                </div>
              </div>
              <dl className="mt-4 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Address</dt>
                  <dd className="mt-0.5">{slot.address}</dd>
                </div>
                {slot.opening_hours && (
                  <div>
                    <dt className="text-muted">Opening hours</dt>
                    <dd className="mt-0.5">{slot.opening_hours}</dd>
                  </div>
                )}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={googleMapsUrl(slot.venue_name, slot.address)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                  Open in Maps ↗
                </a>
                {slot.venue_whatsapp && (
                  <a href={whatsappUrl(slot.venue_whatsapp)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                    WhatsApp venue
                  </a>
                )}
                {slot.venue_instagram && (
                  <a href={instagramUrl(slot.venue_instagram)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                    Instagram
                  </a>
                )}
                <Link href={`/slots?venue=${encodeURIComponent(slot.venue_name)}`} className={smallButtonClass}>
                  More slots here
                </Link>
              </div>
            </section>

            <InfoBox>
              <strong>How it works:</strong> book here, then pay the venue by FPS or PayMe within 1 hour using your booking code as the reference. Show the code at the
              front desk when you arrive.
            </InfoBox>
          </div>

          {/* Wide screens: booking card stays in view */}
          <aside className="hidden lg:sticky lg:top-[100px] lg:block">{booking}</aside>
        </div>
      </Container>
    </main>
  );
}
