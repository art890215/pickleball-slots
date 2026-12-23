import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { VenueBadge } from "@/components/venue-badge";
import { Container, EmptyState, ErrorBox, PageHeading, Tag, cardClass, smallButtonClass } from "@/components/ui";
import { googleMapsUrl, instagramUrl, whatsappUrl } from "@/lib/venue-links";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pickleball courts in Hong Kong | Pickleball Slots HK" };

const REGIONS = ["Hong Kong Island", "Kowloon", "New Territories"] as const;

type Venue = {
  id: string;
  name: string;
  address: string;
  district: string;
  region: string;
  whatsapp: string | null;
  instagram: string | null;
  opening_hours: string | null;
  website: string | null;
  is_claimed: boolean;
};

export default async function CourtsPage({ searchParams }: { searchParams: Promise<{ region?: string; q?: string }> }) {
  const { region, q } = await searchParams;
  const activeRegion = REGIONS.find((r) => r === region);
  const query = q?.trim().slice(0, 80) ?? "";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("venues")
    .select("id, name, address, district, region, whatsapp, instagram, opening_hours, website, is_claimed")
    .eq("status", "approved")
    .order("is_claimed", { ascending: false })
    .order("district")
    .order("name");
  const all = (data ?? []) as Venue[];
  const needle = query.toLowerCase();
  const matches = (v: Venue) => !needle || `${v.name} ${v.district} ${v.address}`.toLowerCase().includes(needle);
  const venues = all.filter((v) => (!activeRegion || v.region === activeRegion) && matches(v));
  const countIn = (r?: string) => all.filter((v) => (!r || v.region === r) && matches(v)).length;

  const tabHref = (r?: string) => {
    const p = new URLSearchParams();
    if (r) p.set("region", r);
    if (query) p.set("q", query);
    const s = p.toString();
    return s ? `/courts?${s}` : "/courts";
  };

  return (
    <main className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container>
        <PageHeading
          eyebrow="Venue directory"
          title="Pickleball courts in Hong Kong"
          description="Private venues across the city. Venues marked “Taking bookings” post discounted slots here."
        />

        {/* Search by name or district */}
        <form action="/courts" role="search" className="mb-4 flex gap-2">
          {activeRegion && <input type="hidden" name="region" value={activeRegion} />}
          <label className="relative block flex-1">
            <span className="sr-only">Search venues</span>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
              <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4" />
            </svg>
            <input
              name="q"
              type="search"
              defaultValue={query}
              placeholder="Search by venue name or district"
              className="h-12 w-full rounded-md border border-field bg-white pr-3 pl-11 text-base outline-none placeholder:text-muted hover:border-ink focus:border-2 focus:border-ink"
            />
          </label>
          <button className="min-h-12 shrink-0 rounded-md border border-field bg-white px-4 text-[15px] font-semibold hover:border-ink hover:bg-surface">Search</button>
        </form>

        {/* Region tabs, underline style like HKPPT's FilterTabs */}
        <nav aria-label="Region" className="no-scrollbar mb-6 flex gap-4 overflow-x-auto border-b border-line sm:gap-6">
          {[undefined, ...REGIONS].map((r) => {
            const selected = activeRegion === r;
            return (
              <Link
                key={r ?? "all"}
                href={tabHref(r)}
                aria-current={selected ? "page" : undefined}
                className={`-mb-px flex min-h-12 shrink-0 items-center gap-2 border-b-2 py-3 text-sm whitespace-nowrap sm:text-[15px] ${
                  selected ? "border-ink font-semibold text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {r ?? "All"}
                <span className="rounded bg-surface px-1.5 py-px text-xs">{countIn(r)}</span>
              </Link>
            );
          })}
        </nav>

        {error && <ErrorBox message={`Couldn't load courts: ${error.message}`} />}

        {venues.length === 0 && !error ? (
          <EmptyState title="No venues match" action={{ href: "/courts", label: "Show all venues" }}>
            {query ? `Nothing matches “${query}”. Try a shorter name or another district.` : "No venues in this area yet."}
          </EmptyState>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {venues.map((v) => (
              <li key={v.id} className={`${cardClass} flex flex-col p-5`}>
                <div className="flex gap-3.5">
                  <VenueBadge name={v.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base leading-snug font-bold tracking-[-0.01em]">{v.name}</h2>
                    <p className="mt-0.5 text-sm text-muted">
                      {v.district} · {v.region}
                    </p>
                    <p className="mt-2">{v.is_claimed ? <Tag tone="success">Taking bookings</Tag> : <Tag>Listing only</Tag>}</p>
                  </div>
                </div>
                <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
                  <div className="flex gap-2">
                    <dt className="w-14 shrink-0 text-muted">Address</dt>
                    <dd>{v.address}</dd>
                  </div>
                  {v.opening_hours && (
                    <div className="flex gap-2">
                      <dt className="w-14 shrink-0 text-muted">Hours</dt>
                      <dd>{v.opening_hours}</dd>
                    </div>
                  )}
                </dl>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  {v.is_claimed && (
                    <Link
                      href={`/slots?venue=${encodeURIComponent(v.name)}`}
                      className="inline-flex min-h-9 items-center rounded-md bg-accent px-3 text-[13px] font-semibold text-ink hover:bg-accent-hover"
                    >
                      See discounted slots
                    </Link>
                  )}
                  <a href={googleMapsUrl(v.name, v.address)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                    Map ↗
                  </a>
                  {v.whatsapp && (
                    <a href={whatsappUrl(v.whatsapp)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                      WhatsApp
                    </a>
                  )}
                  {v.instagram && (
                    <a href={instagramUrl(v.instagram)} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                      Instagram
                    </a>
                  )}
                  {v.website && (
                    <a href={v.website} target="_blank" rel="noopener noreferrer" className={smallButtonClass}>
                      Website
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-8 rounded-md border border-line bg-white p-4 text-sm text-muted">
          Details come from public sources and may change, so please check with the venue before you go. <strong className="text-ink">Own one of these venues?</strong>{" "}
          <Link href="/owner/signup" className="font-semibold text-ink underline underline-offset-4">
            Join to post discounted slots
          </Link>
          .
        </p>
      </Container>
    </main>
  );
}
