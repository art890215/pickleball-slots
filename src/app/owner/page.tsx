import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logOut } from "./actions";
import { VenueForm } from "./venue-form";
import { googleMapsUrl, instagramUrl } from "@/lib/venue-links";
import { VenueBadge } from "@/components/venue-badge";
import { Container, NoticeBox, PageHeading, Tag, buttonClass, cardClass, secondaryButtonClass, smallButtonClass, type TagTone } from "@/components/ui";

export const dynamic = "force-dynamic";

type Venue = {
  id: string;
  name: string;
  address: string;
  district: string;
  region: string;
  whatsapp: string;
  instagram: string | null;
  contact_email: string | null;
  applicant_title: string | null;
  status: "pending" | "approved" | "rejected" | "suspended";
};

const statusText: Record<
  Venue["status"],
  { label: string; note: string; tone: TagTone }
> = {
  pending: {
    label: "Waiting for approval",
    note: "We're reviewing your venue. You'll be able to add slots once it's approved.",
    tone: "warning",
  },
  approved: {
    label: "Approved",
    note: "Your venue is live. Post discounted slots to fill empty court time.",
    tone: "success",
  },
  rejected: {
    label: "Not approved",
    note: "Please contact us on WhatsApp if you think this is a mistake.",
    tone: "danger",
  },
  suspended: {
    label: "Suspended",
    note: "Your venue is hidden from players. Please contact us.",
    tone: "danger",
  },
};

export default async function OwnerHomePage({
  searchParams,
}: {
  searchParams: Promise<{ claimed?: string }>;
}) {
  const { claimed } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/owner/login");

  const [{ data: profile }, { data: links }, { data: districts }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, phone, is_platform_admin")
        .eq("id", user.id)
        .single(),
      supabase
        .from("venue_admins")
        .select(
          "venue:venues(id, name, address, district, region, whatsapp, instagram, contact_email, applicant_title, status)",
        )
        .eq("user_id", user.id),
      supabase
        .from("districts")
        .select("name, region")
        .order("region")
        .order("name"),
    ]);

  const venues = (links ?? [])
    .map((l) => l.venue as unknown as Venue | null)
    .filter((v): v is Venue => v !== null);

  return (
    <main className="pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Container narrow>
        <PageHeading
          eyebrow="For venues"
          title={`Hi ${profile?.full_name ?? "there"}`}
          description={user.email}
          action={
            <form action={logOut}>
              <button className={smallButtonClass}>Log out</button>
            </form>
          }
        />

        <div className="space-y-4">
          {profile?.is_platform_admin && (
            <Link href="/admin" className="flex items-center justify-between gap-3 rounded-md border border-l-[3px] border-line border-l-ink bg-surface px-4 py-3 text-sm">
              <span>Platform admin: claim links, approvals, hidden venues</span>
              <span className="font-semibold">Admin page →</span>
            </Link>
          )}

          {claimed && <NoticeBox message="🎉 Your venue is now yours to manage. Thanks for joining!" />}

          {venues.length === 0 ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold tracking-[-0.02em]">Tell us about your venue</h2>
                <p className="mt-1 text-sm text-muted">Once we approve it, you can start posting discounted slots.</p>
              </div>
              <VenueForm
                districts={districts ?? []}
                defaultName={profile?.full_name ?? ""}
                defaultPhone={profile?.phone ?? ""}
                defaultEmail={user.email ?? ""}
              />
            </div>
          ) : (
            venues.map((v) => {
              const st = statusText[v.status];
              return (
                <section key={v.id} className={`${cardClass} p-5 sm:p-7`}>
                  <div className="flex items-start gap-3.5">
                    <VenueBadge name={v.name} size={48} />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-xl leading-snug font-bold tracking-[-0.02em]">{v.name}</h2>
                      <p className="mt-0.5 text-sm text-muted">
                        {v.district} · {v.region}
                      </p>
                    </div>
                    <Tag tone={st.tone}>{st.label}</Tag>
                  </div>
                  <p className="mt-4 text-sm text-muted">{st.note}</p>

                  {v.status === "approved" && (
                    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                      <Link href={`/owner/venue/${v.id}`} className={buttonClass}>
                        Manage slots and bookings
                      </Link>
                      <Link href={`/owner/venue/${v.id}/setup`} className={secondaryButtonClass}>
                        Venue setup
                      </Link>
                    </div>
                  )}

                  <details className="group mt-5 border-t border-line pt-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
                      Venue details
                      <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                        <path d="m7 10 5 5 5-5" />
                      </svg>
                    </summary>
                    <dl className="mt-3 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-muted">Address</dt>
                        <dd>
                          {v.address}{" "}
                          <a href={googleMapsUrl(v.name, v.address)} target="_blank" rel="noopener noreferrer" className="font-semibold whitespace-nowrap underline underline-offset-2">
                            Map ↗
                          </a>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted">WhatsApp</dt>
                        <dd>{v.whatsapp}</dd>
                      </div>
                      {v.instagram && (
                        <div>
                          <dt className="text-muted">Instagram</dt>
                          <dd>
                            <a href={instagramUrl(v.instagram)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                              @{v.instagram}
                            </a>
                          </dd>
                        </div>
                      )}
                      {v.contact_email && (
                        <div>
                          <dt className="text-muted">Email</dt>
                          <dd className="break-all">{v.contact_email}</dd>
                        </div>
                      )}
                      {v.applicant_title && (
                        <div>
                          <dt className="text-muted">Applied by</dt>
                          <dd>
                            {profile?.full_name}, {v.applicant_title}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </details>
                </section>
              );
            })
          )}
        </div>
      </Container>
    </main>
  );
}
