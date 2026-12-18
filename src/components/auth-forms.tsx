"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { logIn, signUp } from "@/app/owner/actions";
import { ErrorBox, Field, NoticeBox, buttonClass, inputClass } from "@/components/ui";

// Centred card used by every log-in and sign-up screen.
function AuthShell({ eyebrow, title, intro, children, footer }: { eyebrow: string; title: string; intro?: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <main className="px-4 pt-8 pb-16 sm:pt-14 sm:pb-24">
      <div className="mx-auto w-full max-w-[460px]">
        <div className="rounded-xl border border-ink/8 bg-white p-6 sm:p-9">
          <p className="text-sm text-muted">{eyebrow}</p>
          <h1 className="mt-1.5 text-[28px] leading-tight font-bold tracking-[-0.03em]">{title}</h1>
          {intro && <p className="mt-2 text-[15px] leading-relaxed text-muted">{intro}</p>}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-5 text-center text-sm text-muted">{footer}</p>
      </div>
    </main>
  );
}

type Audience = "player" | "owner";

function withNext(path: string, next: string | null) {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

function LoginInner({ audience }: { audience: Audience }) {
  const [state, action, pending] = useActionState(logIn, undefined);
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const signupPath = audience === "owner" ? "/owner/signup" : "/signup";
  return (
    <AuthShell
      eyebrow={audience === "owner" ? "For venues" : "Welcome back"}
      title={audience === "owner" ? "Venue log in" : "Log in"}
      intro={audience === "player" && next.startsWith("/slots/") ? "Log in to book this slot." : audience === "owner" ? "Manage your slots and bookings." : undefined}
      footer={
        <>
          New here?{" "}
          <Link href={withNext(signupPath, next || null)} className="font-semibold text-ink underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <form action={action} className="space-y-4">
        {params.get("confirmed") && <NoticeBox message="Your email is confirmed. Please log in." />}
        <input type="hidden" name="next" value={next || (audience === "owner" ? "/owner" : "/bookings")} />
        <Field label="Email">
          <input name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <Field label="Password">
          <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
        </Field>
        <ErrorBox message={state?.error} />
        <button disabled={pending} className={buttonClass}>{pending ? "Logging in…" : "Log in"}</button>
      </form>
    </AuthShell>
  );
}

function SignUpInner({ audience }: { audience: Audience }) {
  const [state, action, pending] = useActionState(signUp, undefined);
  const next = useSearchParams().get("next") ?? "";
  const claiming = next.startsWith("/claim/");
  const loginPath = audience === "owner" ? "/owner/login" : "/login";
  const title = audience === "player" ? "Create your account" : claiming ? "Create your account" : "List your venue";
  const intro =
    audience === "player"
      ? "Book discounted court slots across Hong Kong."
      : claiming
        ? "Create an account, then confirm your venue's details to claim it."
        : "Create an account, then tell us about your venue. We'll review it before it goes live.";
  return (
    <AuthShell
      eyebrow={audience === "owner" ? "For venues" : "Free account"}
      title={title}
      intro={intro}
      footer={
        <>
          Already have an account?{" "}
          <Link href={withNext(loginPath, next || null)} className="font-semibold text-ink underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      {state?.notice ? (
        <NoticeBox message={state.notice} />
      ) : (
        <form action={action} className="space-y-4">
          <input type="hidden" name="next" value={next || (audience === "owner" ? "/owner" : "/slots")} />
          <input type="hidden" name="ask_phone" value={audience === "player" ? "1" : "0"} />
          <Field label="Your name">
            <input name="full_name" autoComplete="name" required className={inputClass} />
          </Field>
          {audience === "player" && (
            <Field label="Mobile number" hint="Venues use this to contact you about your booking">
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="9123 4567" required className={inputClass} />
            </Field>
          )}
          <Field label="Email" hint={audience === "player" ? "Booking codes are sent here" : undefined}>
            <input name="email" type="email" autoComplete="email" required className={inputClass} />
          </Field>
          <Field label="Password" hint="At least 8 characters">
            <input name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
          </Field>
          <ErrorBox message={state?.error} />
          <button disabled={pending} className={buttonClass}>{pending ? "Creating account…" : "Create account"}</button>
        </form>
      )}
    </AuthShell>
  );
}

export function LoginForm({ audience }: { audience: Audience }) {
  return <Suspense><LoginInner audience={audience} /></Suspense>;
}
export function SignUpForm({ audience }: { audience: Audience }) {
  return <Suspense><SignUpInner audience={audience} /></Suspense>;
}
