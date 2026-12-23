import Image from "next/image";
import Link from "next/link";
import { Container, smallButtonClass } from "@/components/ui";
import { SlotCard } from "@/components/slot-card";
import { addDays, formatDay, hkDate, todayHK } from "@/lib/hk-time";
import { DAYS_SHOWN, REGIONS, TIMES, parseFilters, searchSlots, shortDayLabel, slotRate } from "@/lib/slot-search";

export const dynamic = "force-dynamic";

const STEPS = [
  ["1", "Pick a slot", "Spare court time at 20–40% off, all over Hong Kong."],
  ["2", "Pay the venue", "By FPS or PayMe within 1 hour, with your booking code."],
  ["3", "Play", "Show your booking code at the front desk."],
];

const fieldLabel = "mb-1.5 block text-sm font-semibold text-ink";
const selectClass =
  "h-12 w-full appearance-none rounded-md border border-field bg-white pr-9 pl-3 text-base text-ink outline-none hover:border-ink focus:border-2 focus:border-ink";

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-2.5 h-[18px] w-[18px] -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path d="m7 10 5 5 5-5" />
    </svg>
  );
}

export default async function Home() {
  const today = todayHK();
  const { slots } = await searchSlots(parseFilters({}));
  const next = slots.slice(0, 6);
  const best = slots.reduce((m, s) => Math.max(m, slotRate(s)), 0);

  return (
    <main>
      {/* Photo hero with a quick search, like the HKPPT home page */}
      <section className="relative isolate overflow-hidden">
        <Image src="/brand/court-hero.jpg" alt="" fill priority sizes="100vw" className="-z-20 object-cover object-[center_60%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--color-ink)_84%,transparent)_0%,color-mix(in_oklab,var(--color-ink)_62%,transparent)_52%,color-mix(in_oklab,var(--color-ink)_30%,transparent)_100%)]" />
        <div className="mx-auto grid max-w-[1344px] items-center gap-8 px-[18px] py-11 lg:grid-cols-[minmax(0,1.15fr)_minmax(380px,.85fr)] lg:gap-[6vw] lg:px-[clamp(24px,7vw,120px)] lg:py-20">
          <div className="max-w-[720px] text-white">
            <span className="inline-flex h-[26px] items-center rounded-full border border-accent/55 bg-accent/10 px-3 text-[11px] font-bold tracking-[0.11em] text-accent uppercase">
              Hong Kong pickleball
            </span>
            <h1 className="mt-4 mb-5 text-[44px] leading-[1.05] font-bold tracking-[-0.04em] text-white md:text-[clamp(48px,5vw,72px)]">
              Play more.
              <br />
              Pay less.
            </h1>
            <p className="max-w-[560px] text-[17px] leading-relaxed text-white/80 md:text-[19px]">
              Book spare court time at private pickleball venues across Hong Kong, 20–40% off. Pay the venue directly by FPS or PayMe.
            </p>
            <p className="mt-7 flex flex-wrap items-center gap-2.5 text-sm text-white/80">
              <span aria-hidden className={`h-2 w-2 rounded-full ${slots.length ? "bg-accent" : "bg-white/60"}`} />
              {slots.length ? (
                <span>
                  <b className="font-bold text-accent">{slots.length} slots</b> open in the next 14 days{best ? `, up to ${best}% off` : ""}
                </span>
              ) : (
                "New slots are posted every day"
              )}
            </p>
          </div>

          <form action="/slots" className="w-full max-w-[460px] rounded-lg border border-white/70 bg-white p-6 text-ink md:p-8">
            <h2 className="text-[22px] leading-tight font-bold tracking-[-0.025em]">Find a discounted court</h2>
            <p className="mt-1 text-sm text-muted">Pick a day, area and time. You can change these later.</p>
            <div className="mt-5 space-y-4">
              <label className="block">
                <span className={fieldLabel}>Day</span>
                <span className="relative block">
                  <select name="date" defaultValue="" className={selectClass}>
                    <option value="">Any day (next 14 days)</option>
                    {Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, i)).map((d) => (
                      <option key={d} value={d}>
                        {d === today ? `Today, ${formatDay(d)}` : d === addDays(today, 1) ? `Tomorrow, ${formatDay(d)}` : formatDay(d)}
                      </option>
                    ))}
                  </select>
                  <Chevron />
                </span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className={fieldLabel}>Area</span>
                  <span className="relative block">
                    <select name="region" defaultValue="" className={selectClass}>
                      <option value="">All areas</option>
                      {REGIONS.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                    <Chevron />
                  </span>
                </label>
                <label className="block">
                  <span className={fieldLabel}>Time</span>
                  <span className="relative block">
                    <select name="time" defaultValue="" className={selectClass}>
                      <option value="">Any time</option>
                      {TIMES.map((t) => (
                        <option key={t.key} value={t.key}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <Chevron />
                  </span>
                </label>
              </div>
            </div>
            <button className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-accent px-4 text-[15px] font-semibold text-ink transition-colors hover:bg-accent-hover">
              Search slots
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <p className="mt-3 text-center text-sm text-muted">
              or{" "}
              <Link href="/courts" className="font-semibold text-ink underline underline-offset-4">
                browse all courts
              </Link>
            </p>
          </form>
        </div>
      </section>

      {/* How it works, as a strip under the hero */}
      <section aria-label="How it works" className="border-b border-line bg-white">
        <ol className="mx-auto grid max-w-[1240px] px-2 py-4 md:grid-cols-3">
          {STEPS.map(([n, title, text]) => (
            <li key={n} className="flex items-center gap-4 px-4 py-3 md:border-r md:border-line md:px-7 md:last:border-r-0">
              <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full border border-ink bg-accent text-xs font-bold">{n}</span>
              <span>
                <span className="block text-[15px] font-bold">{title}</span>
                <span className="block text-[13px] text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Container className="py-12 sm:py-16">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="section-label">Open now</p>
            <h2 className="mt-1 text-[26px] leading-tight font-bold tracking-[-0.03em] sm:text-[32px]">Next available slots</h2>
          </div>
          {slots.length > 0 && (
            <Link href="/slots" className={smallButtonClass}>
              See all {slots.length} slots →
            </Link>
          )}
        </div>
        {next.length ? (
          <div className="grid gap-2.5 md:grid-cols-2">
            {next.map((s) => (
              <SlotCard key={s.slot_id} s={s} showDay={shortDayLabel(hkDate(s.starts_at))} />
            ))}
          </div>
        ) : (
          <div className="rounded-md border border-line bg-white px-6 py-10 text-center text-muted">
            No slots are open right now. Venues post spare court time every day, so check back soon.
          </div>
        )}

        {/* For venue owners */}
        <section className="mt-12 grid items-center gap-6 overflow-hidden rounded-xl bg-ink p-6 text-white sm:mt-16 sm:p-10 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-[11px] font-bold tracking-[0.11em] text-accent uppercase">For venue owners</p>
            <h2 className="mt-2 text-[26px] leading-tight font-bold tracking-[-0.03em] text-white sm:text-[32px]">Fill your empty court time</h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-white/72">
              Post a spare slot in seconds from your phone. Players pay you directly by FPS or PayMe, with no fees at launch.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row md:flex-col">
            <Link href="/owner/signup" className="inline-flex min-h-12 items-center justify-center rounded-md bg-accent px-5 text-[15px] font-semibold text-ink hover:bg-accent-hover">
              List your venue
            </Link>
            <Link href="/owner/login" className="inline-flex min-h-12 items-center justify-center rounded-md border border-white/35 px-5 text-[15px] font-semibold text-white hover:border-white">
              Venue log in
            </Link>
          </div>
        </section>
      </Container>
    </main>
  );
}
