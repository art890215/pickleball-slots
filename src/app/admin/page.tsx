import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { VenueBadge } from "@/components/venue-badge";
import { googleMapsUrl, whatsappUrl } from "@/lib/venue-links";
import { createClaimLink, setVenueStatus } from "./actions";
import { CopyButton } from "@/components/copy-button";
import { Container, PageHeading, SectionCard, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin | Pickleball Slots HK", robots: { index: false } };

type Venue = {
  id: string;
  name: string;
  address: string;
  district: string;
  region: string;
  whatsapp: string | null;
  instagram: string | null;
  contact_email: string | null;
  applicant_title: string | null;
  status: string;
  is_claimed: boolean;
  created_at: string;
  venue_claims: { token: string; used_at: string | null } | { token: string; used_at: string | null }[] | null;
};

function claimOf(v: Venue) {
  const c = Array.isArray(v.venue_claims) ? v.venue_claims[0] : v.venue_claims;
  return c ?? null;
}

const smallBtn = "inline-flex min-h-9 items-center rounded-md border border-field bg-white px-3 text-[13px] font-semibold text-ink hover:border-ink hover:bg-surface";
const greenBtn = "inline-flex min-h-9 items-center rounded-md bg-accent px-3 text-[13px] font-semibold text-ink hover:bg-accent-hover";

function StatusButton({ id, status, label, className }: { id: string; status: string; label: string; className: string }) {
  return (
    <form action={setVenueStatus}>
      <input type="hidden" name="venue_id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={className}>{label}</button>
    </form>
  );
}

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/owner/login?next=/admin");

  const { data: me } = await supabase.from("profiles").select("is_platform_admin").eq("id", user.id).single();
  if (!me?.is_platform_admin) {
    return (
      <main className="pt-6 pb-16 sm:pt-10">
        <Container narrow>
          <PageHeading eyebrow="Platform admin" title="Admins only" description="This page is for the platform admin." />
        </Container>
      </main>
    );
  }

  const { data } = await supabase
    .from("venues")
    .select(
      "id, name, address, district, region, whatsapp, instagram, contact_email, applicant_title, status, is_claimed, created_at, venue_claims(token, used_at)",
    )
    .order("name");
  const venues = (data ?? []) as Venue[];

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;

  const applications = venues.filter((v) => v.is_claimed && v.status === "pending");
  const hidden = venues.filter((v) => !v.is_claimed && v.status === "pending");
  const unclaimed = venues.filter((v) => !v.is_claimed && v.status === "approved");
  const claimedCount = venues.filter((v) => v.is_claimed && v.status === "approved").length;

  const stats = [
    { label: "Waiting for approval", value: applications.length, alert: applications.length > 0 },
    { label: "Venues joined", value: claimedCount },
    { label: "Listed, not claimed", value: unclaimed.length },
    { label: "Hidden", value: hidden.length },
  ];

  return (
    <main className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container>
        <PageHeading
          eyebrow="Platform admin"
          title="Admin"
          description="Approve venue owners, send claim links, and choose which venues show on the Courts page."
          action={
            <Link href="/courts" className={smallBtn}>
              View public directory ↗
            </Link>
          }
        />

        <dl className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((st) => (
            <div key={st.label} className={`rounded-[10px] border p-4 sm:p-5 ${st.alert ? "border-warn-line bg-warn-soft" : "border-ink/8 bg-white"}`}>
              <dt className={`text-[13px] ${st.alert ? "text-warn" : "text-muted"}`}>{st.label}</dt>
              <dd className="mt-1 text-[32px] leading-none font-bold tracking-[-0.03em] tabular-nums">{st.value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <SectionCard title={`Owner applications (${applications.length})`} description="New venues that signed up themselves. Check the details, then approve.">
              {applications.length === 0 && <p className="text-sm text-muted">None waiting.</p>}
              <div className="space-y-3">
                {applications.map((v) => (
                  <div key={v.id} className="rounded-md border border-line p-4">
                    <div className="flex gap-3">
                      <VenueBadge name={v.name} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{v.name}</p>
                        <p className="text-sm text-muted">
                          {v.address} · {v.district}
                        </p>
                      </div>
                      <Tag tone="warning">Pending</Tag>
                    </div>
                    <dl className="mt-3 grid gap-x-4 gap-y-1.5 border-t border-line pt-3 text-sm sm:grid-cols-2">
                      <div><dt className="inline text-muted">WhatsApp </dt><dd className="inline">{v.whatsapp}</dd></div>
                      <div><dt className="inline text-muted">Instagram </dt><dd className="inline">@{v.instagram}</dd></div>
                      <div className="break-all"><dt className="inline text-muted">Email </dt><dd className="inline">{v.contact_email}</dd></div>
                      <div><dt className="inline text-muted">Applicant </dt><dd className="inline">{v.applicant_title}</dd></div>
                    </dl>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <StatusButton id={v.id} status="approved" label="Approve" className={greenBtn} />
                      <StatusButton id={v.id} status="rejected" label="Reject" className={smallBtn} />
                      <a href={googleMapsUrl(v.name, v.address)} target="_blank" rel="noopener noreferrer" className={smallBtn}>
                        Map ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard
              title={`Hidden venues to review (${hidden.length})`}
              description="Imported venues that need checking first (see the “Please Check” column in the venue spreadsheet). Show them once you've confirmed the details."
            >
              {hidden.length === 0 && <p className="text-sm text-muted">None. All imported venues are showing.</p>}
              <ul className="divide-y divide-line">
                {hidden.map((v) => (
                  <li key={v.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <VenueBadge name={v.name} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{v.name}</span>
                      <span className="block text-xs text-muted">{v.district}</span>
                    </span>
                    <StatusButton id={v.id} status="approved" label="Show on Courts page" className={`${greenBtn} shrink-0`} />
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>

          <SectionCard
            title={`Claim links (${unclaimed.length})`}
            description="Send each venue its private link. Once they claim it, the venue is theirs and goes live straight away. Anyone with a link can claim that venue, so only send it to the owner."
          >
            <div className="divide-y divide-line">
              {unclaimed.map((v) => {
                const claim = claimOf(v);
                const link = claim ? `${origin}/claim/${claim.token}` : null;
                const message = link
                  ? `Hi ${v.name}! Your venue is listed on Pickleball Slots HK. Claim your free listing here to post discounted slots and fill empty court time: ${link}`
                  : "";
                return (
                  <details key={v.id} className="group py-1 first:pt-0 last:pb-0">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3">
                      <VenueBadge name={v.name} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{v.name}</span>
                        <span className="block text-xs text-muted">{v.district}</span>
                      </span>
                      {link ? <Tag tone="info">Link ready</Tag> : <Tag>No link yet</Tag>}
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                        <path d="m7 10 5 5 5-5" />
                      </svg>
                    </summary>
                    <div className="mb-3 ml-11 space-y-2.5 text-sm">
                      {link ? (
                        <>
                          <p className="rounded-md bg-surface px-3 py-2 font-mono text-xs break-all">{link}</p>
                          <div className="flex flex-wrap gap-2">
                            {v.whatsapp && (
                              <a href={whatsappUrl(v.whatsapp, message)} target="_blank" rel="noopener noreferrer" className={greenBtn}>
                                Send on WhatsApp
                              </a>
                            )}
                            <CopyButton text={message} label="Copy message" />
                            <CopyButton text={link} />
                          </div>
                        </>
                      ) : (
                        <form action={createClaimLink}>
                          <input type="hidden" name="venue_id" value={v.id} />
                          <button className={greenBtn}>Create claim link</button>
                        </form>
                      )}
                      <StatusButton id={v.id} status="pending" label="Hide from directory" className={smallBtn} />
                    </div>
                  </details>
                );
              })}
            </div>
          </SectionCard>
        </div>
      </Container>
    </main>
  );
}
