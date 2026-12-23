import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logOut } from "@/app/owner/actions";
import { AccountMenu, DesktopNav, MobileDock } from "@/components/site-nav";
import { SITE_THEME } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  // Needed so the social-preview image gets a full web address. Vercel sets this automatically.
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000",
  ),
  title: "Pickleball Slots HK | by HKPPT",
  description: "Discounted last-minute pickleball court slots across Hong Kong, from the Hong Kong Premier Pickleball Tournament team.",
  openGraph: {
    title: "Pickleball Slots HK | by HKPPT",
    description: "Play more, pay less: discounted pickleball court slots across Hong Kong.",
    images: [{ url: "/brand/court-hero.jpg", width: 1600, height: 1066, alt: "Pickleball paddles and ball on a court" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

async function currentUser() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
    return { email: user.email ?? "", name: (profile?.full_name as string | undefined) ?? "" };
  } catch {
    // Missing settings or Supabase unreachable: show the logged-out header rather than failing the page.
    return null;
  }
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await currentUser();
  return (
    <html lang="en" data-theme={SITE_THEME}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a href="#content" className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-sm font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        <header className="sticky top-0 z-40 border-b border-ink/9 bg-white">
          <div className="mx-auto flex min-h-16 w-full max-w-[1344px] items-center gap-7 px-4 sm:px-6 lg:min-h-[76px] lg:px-8">
            <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Pickleball Slots HK, home">
              <span aria-hidden className="h-3 w-3 rounded-full bg-accent ring-[3px] ring-ink" />
              <span className="leading-tight">
                <span className="block text-[15px] font-bold tracking-[-0.02em] text-ink">Pickleball Slots HK</span>
                <span className="block text-[11px] font-medium text-muted">by HKPPT</span>
              </span>
            </Link>
            <DesktopNav />
            <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
              {user ? (
                <AccountMenu name={user.name} email={user.email} logOut={logOut} />
              ) : (
                <Link
                  href="/login"
                  className="inline-flex min-h-[38px] items-center rounded-md border border-field px-3 text-[13px] font-semibold whitespace-nowrap text-ink hover:border-ink hover:bg-surface"
                >
                  Log in
                </Link>
              )}
            </div>
          </div>
        </header>

        <div id="content" className="flex-1">
          {children}
        </div>

        <footer className="mb-[calc(72px+env(safe-area-inset-bottom))] bg-ink px-6 py-6 text-sm text-white/72 lg:mb-0 lg:px-12">
          <div className="mx-auto flex max-w-[1344px] flex-wrap items-center justify-between gap-4">
            <p>© {new Date().getFullYear()} Pickleball Slots HK · by HKPPT</p>
            <nav aria-label="Footer" className="flex flex-wrap gap-6">
              <Link href="/courts" className="hover:text-white">All courts</Link>
              <Link href="/owner/signup" className="hover:text-white">List your venue</Link>
              <a href="mailto:hello@hkppt.hk" className="hover:text-white">hello@hkppt.hk</a>
            </nav>
          </div>
        </footer>

        <MobileDock />
      </body>
    </html>
  );
}
