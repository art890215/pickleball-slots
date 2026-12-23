"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Navigation for the whole site, modelled on the HKPPT AppShell:
// a white top bar with page links on wide screens, and a white bottom dock on phones.

export const NAV = [
  { href: "/slots", label: "Find a slot", short: "Slots", match: ["/slots"], icon: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4" },
  { href: "/courts", label: "Courts", short: "Courts", match: ["/courts"], icon: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" },
  { href: "/bookings", label: "My bookings", short: "Bookings", match: ["/bookings"], icon: "M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Zm4 9 2 2 4-4" },
  { href: "/owner", label: "For venues", short: "Venues", match: ["/owner", "/claim", "/admin"], icon: "M3.5 10.8 12 3.8l8.5 7v9.4h-6v-6h-5v6h-6z" },
] as const;

function isActive(path: string, match: readonly string[]) {
  return match.some((m) => path === m || path.startsWith(`${m}/`));
}

export function DesktopNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="mx-auto hidden gap-1 lg:flex">
      {NAV.map((t) => {
        const active = isActive(path, t.match);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-10 items-center rounded-[9px] px-[13px] text-sm whitespace-nowrap transition-colors ${
              active ? "bg-accent-soft font-semibold text-ink" : "font-medium text-muted hover:bg-surface hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileDock() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 gap-1 border-t border-ink/12 bg-white px-1 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] lg:hidden"
    >
      {NAV.map((t) => {
        const active = isActive(path, t.match);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-[5px] rounded-[10px] px-0.5 py-[7px] transition-colors ${
              active ? "bg-accent-soft text-ink" : "text-muted hover:bg-surface hover:text-ink"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={t.icon} />
            </svg>
            <span className="w-full truncate text-center text-[11px] leading-tight font-medium">{t.short}</span>
          </Link>
        );
      })}
    </nav>
  );
}

// Initials button that opens a small account menu.
export function AccountMenu({ name, email, logOut }: { name: string; email: string; logOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || email[0]?.toUpperCase() || "?";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name || email}`}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 rounded-full py-[5px] pr-2 pl-[5px] text-ink transition-colors hover:bg-surface ${open ? "bg-surface" : ""}`}
      >
        <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-ink text-xs font-semibold text-accent">{initials}</span>
        <span className="hidden max-w-[130px] truncate text-[13px] lg:inline">{name || email}</span>
        <svg viewBox="0 0 24 24" className="hidden h-4 w-4 lg:block" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-[230px] rounded-[10px] border border-line bg-white p-1.5">
          <div className="px-3 py-3">
            <p className="truncate text-sm font-semibold">{name || "Your account"}</p>
            <p className="truncate text-xs text-muted">{email}</p>
          </div>
          <div className="mb-1 border-t border-line" />
          <Link role="menuitem" href="/bookings" className="flex min-h-11 items-center rounded-md px-3 text-sm hover:bg-surface">
            My bookings
          </Link>
          <Link role="menuitem" href="/owner" className="flex min-h-11 items-center rounded-md px-3 text-sm hover:bg-surface">
            My venue
          </Link>
          <form action={logOut}>
            <button role="menuitem" className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm hover:bg-surface">
              Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
