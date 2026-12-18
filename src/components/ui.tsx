// Shared building blocks, modelled on the HKPPT site's components
// (PageHeading, SectionCard, AppTag, EmptyStatePanel, MUI Alert and button styles).

import Link from "next/link";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[13px] leading-normal text-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "block h-12 w-full rounded-md border border-field bg-white px-3.5 text-base text-ink outline-none transition-colors placeholder:text-muted hover:border-ink focus:border-2 focus:border-ink focus:px-[13px] disabled:bg-surface";

// Primary action: lime with ink text, like HKPPT's contained buttons.
export const buttonClass =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-lime px-[18px] text-[15px] font-semibold text-ink transition-colors hover:bg-lime-hover disabled:cursor-not-allowed disabled:border disabled:border-line disabled:bg-surface disabled:text-muted";

// Secondary action: outlined.
export const secondaryButtonClass =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-field bg-white px-[18px] text-[15px] font-semibold text-ink transition-colors hover:border-ink hover:bg-surface disabled:opacity-50";

// Dark action, for use on light cards when lime would compete with a price tag.
export const darkButtonClass =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-ink px-[18px] text-[15px] font-semibold text-white transition-colors hover:bg-ink-2 disabled:opacity-50";

// Small outlined button, e.g. Map / WhatsApp links.
export const smallButtonClass =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-field bg-white px-3 text-[13px] font-semibold text-ink transition-colors hover:border-ink hover:bg-surface";

export const cardClass = "rounded-[10px] border border-ink/8 bg-white";

function Alert({ tone, children, role }: { tone: "info" | "success" | "warning" | "error"; children: React.ReactNode; role?: string }) {
  const tones = {
    info: "border-line border-l-ink bg-surface text-ink",
    success: "border-line border-l-ink bg-lime-soft text-ink",
    warning: "border-warn-line border-l-warn-line bg-warn-soft text-warn",
    error: "border-line border-l-danger bg-white text-danger",
  };
  return (
    <div role={role} className={`rounded-md border border-l-[3px] px-3.5 py-2.5 text-sm leading-normal ${tones[tone]}`}>
      {children}
    </div>
  );
}

export function ErrorBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return <Alert tone="error" role="alert">{message}</Alert>;
}

export function NoticeBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return <Alert tone="success" role="status">{message}</Alert>;
}

export function InfoBox({ children }: { children: React.ReactNode }) {
  return <Alert tone="info">{children}</Alert>;
}

export function WarningBox({ children }: { children: React.ReactNode }) {
  return <Alert tone="warning">{children}</Alert>;
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        {eyebrow && <p className="text-sm text-muted">{eyebrow}</p>}
        <h1 className="mt-1.5 text-[30px] leading-[1.15] font-bold [overflow-wrap:anywhere] sm:text-[40px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`${cardClass} p-[18px] sm:p-7 ${className}`}>
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg leading-snug font-bold tracking-[-0.02em] sm:text-xl">{title}</h2>}
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TAG_TONES = {
  default: "border-line bg-white text-muted",
  success: "border-line bg-lime-soft text-ink",
  warning: "border-warn-line bg-warn-soft text-warn",
  danger: "border-line bg-surface text-danger",
  info: "border-line bg-surface text-ink",
  dark: "border-ink bg-ink text-lime",
};
export type TagTone = keyof typeof TAG_TONES;

export function Tag({ children, tone = "default" }: { children: React.ReactNode; tone?: TagTone }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs leading-normal font-semibold whitespace-nowrap ${TAG_TONES[tone]}`}>
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: { href: string; label: string };
}) {
  return (
    <div className="rounded-md border border-line bg-white px-6 py-10 text-center">
      <p className="text-base font-semibold text-ink">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</div>}
      {action && (
        <Link href={action.href} className={`${smallButtonClass} mt-4`}>
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 18l-6-6 6-6" />
      </svg>
      {children}
    </Link>
  );
}

// Page width wrapper, like HKPPT's PageContainer.
export function Container({ children, narrow = false, className = "" }: { children: React.ReactNode; narrow?: boolean; className?: string }) {
  return <div className={`mx-auto w-full px-4 sm:px-8 ${narrow ? "max-w-[760px]" : "max-w-[1180px]"} ${className}`}>{children}</div>;
}
