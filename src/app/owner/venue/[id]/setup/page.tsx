import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { BackLink, PageHeading } from "@/components/ui";
import { DetailsForm } from "./details-form";
import { CourtsSetup } from "./courts-setup";
import { PriceListEditor } from "./price-list-editor";
import { PaymentForm } from "./payment-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Set up your venue | Pickleball Slots HK", robots: { index: false } };

function Step({ n, title, done, children, open }: { n: number; title: string; done: boolean; children: React.ReactNode; open: boolean }) {
  return (
    <details open={open} className="group rounded-[10px] border border-ink/8 bg-white">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-4">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
            done ? "border border-ink bg-accent text-ink" : "border-2 border-field text-muted"
          }`}
        >
          {done ? "✓" : n}
        </span>
        <span className="flex-1 font-semibold">{title}</span>
        <span className="text-muted transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="border-t border-line p-5">{children}</div>
    </details>
  );
}

export default async function SetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ claimed?: string }>;
}) {
  const { id } = await params;
  const { claimed } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/owner/login?next=/owner/venue/${id}/setup`);

  const { data: link } = await supabase.from("venue_admins").select("venue_id").eq("user_id", user.id).eq("venue_id", id).maybeSingle();
  if (!link) notFound();

  const [{ data: venue }, { data: courts }, { data: rules }, { data: districts }, { data: payment }] = await Promise.all([
    supabase.from("venues").select("id, name, address, district, opening_hours, whatsapp, instagram, contact_email, website").eq("id", id).single(),
    supabase.from("courts").select("id, name").eq("venue_id", id).order("name"),
    supabase.from("venue_price_rules").select("days, start_time, end_time, price_per_hour").eq("venue_id", id).order("created_at"),
    supabase.from("districts").select("name, region").order("region").order("name"),
    supabase.from("venue_payment_details").select("fps_id, payme_id, account_name").eq("venue_id", id).maybeSingle(),
  ]);
  if (!venue) notFound();

  const detailsDone = !!(venue.whatsapp && venue.instagram && venue.contact_email && venue.address !== "Address to be confirmed");
  const courtsDone = (courts ?? []).length > 0;
  const pricesDone = (rules ?? []).length > 0;
  const paymentDone = !!payment;
  const allDone = detailsDone && courtsDone && pricesDone && paymentDone;
  const firstOpen = !detailsDone ? 1 : !pricesDone ? 3 : !paymentDone ? 4 : 0;

  return (
    <main className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-16 sm:px-8 sm:pt-10 sm:pb-24 space-y-4">
      <div>
        <BackLink href="/owner">My venue</BackLink>
        <PageHeading eyebrow="Venue setup" title={venue.name} />
      </div>

      <div className="rounded-md border border-l-[3px] border-line border-l-ink bg-accent-soft p-3 text-sm text-ink">
        {claimed && <strong className="mb-1 block">🎉 {venue.name} is now yours. Welcome!</strong>}
        {allDone
          ? "All set! You can change these any time."
          : "Four quick steps before players can book. We filled in what we found online, so please check it's right."}
      </div>

      <Step n={1} title="Check your venue details" done={detailsDone} open={firstOpen === 1}>
        <DetailsForm venue={venue} districts={districts ?? []} />
      </Step>
      <Step n={2} title={`Courts (${(courts ?? []).length})`} done={courtsDone} open={false}>
        <CourtsSetup venueId={id} courts={courts ?? []} />
      </Step>
      <Step n={3} title="Your original prices" done={pricesDone} open={firstOpen === 3}>
        <p className="mb-3 text-sm text-muted">
          Enter your normal court prices for each day and time. When you post a slot, its original price is filled in
          from this list, and the discount is taken off.
        </p>
        <PriceListEditor venueId={id} initial={(rules ?? []).map((r) => ({ ...r, price_per_hour: Number(r.price_per_hour) }))} />
      </Step>

      <Step n={4} title="How players pay you" done={paymentDone} open={firstOpen === 4}>
        <PaymentForm venueId={id} initial={payment ?? null} />
      </Step>

      <Link
        href={`/owner/venue/${id}`}
        className={`flex min-h-12 items-center justify-center rounded-md px-4 text-[15px] font-semibold ${
          allDone ? "bg-accent text-ink hover:bg-accent-hover" : "border border-field bg-white text-muted"
        }`}
      >
        {allDone ? "Post slots →" : "Skip for now → Manage slots"}
      </Link>
    </main>
  );
}
