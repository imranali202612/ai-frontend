import Link from "next/link";

import { Brand } from "@/components/app/brand";

/**
 * Full marketing footer. Grounds MIA in the wider Innowi platform: the
 * tagline, the product map (linked to innowi.com), company links, brand
 * social channels, and the support/legal links. Pure server component
 * (no hooks) so it renders inside the server page.
 */

const PLATFORM = [
  { label: "Restaurant POS", href: "https://innowi.com/restaurant-pos/" },
  { label: "Online Ordering & Delivery", href: "https://innowi.com/online-ordering-delivery/" },
  { label: "Kiosk Ordering", href: "https://innowi.com/kiosk-ordering/" },
  { label: "Tabletop QR Ordering", href: "https://innowi.com/tabletop-qr-ordering/" },
  { label: "Kitchen Display System", href: "https://innowi.com/kitchen-display-system/" },
  { label: "Restaurant Management App", href: "https://innowi.com/restaurant-management-app/" },
  { label: "OrderHub", href: "https://innowi.com/orderhub/" },
  { label: "InnowiDash", href: "https://innowi.com/innowidash/" },
  { label: "Marketing & Rewards", href: "https://innowi.com/marketing-solutions/" },
] as const;

const PRODUCT_LINKS = [
  { label: "How it works", href: "/#how" },
  { label: "The five agents", href: "/#agents" },
  { label: "Platform", href: "/#platform" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Attribution", href: "/#attribution" },
  { label: "Book a demo", href: "/contact?topic=demo" },
  { label: "Contact us", href: "/contact" },
  { label: "Open Studio", href: "/login" },
] as const;

const SUPPORT = [
  { label: "Terms of Services", href: "https://innowi.com/terms-of-services/" },
  { label: "Privacy Policy", href: "https://innowi.com/privacy-policy/" },
  { label: "Cookies Policy", href: "https://innowi.com/cookies-policy/" },
] as const;

const SOCIALS = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/InnowInc",
    path: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/innowi.inc/",
    path: "M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0Zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227a3.81 3.81 0 0 1-.899 1.382 3.744 3.744 0 0 1-1.38.896c-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03Zm0 3.678a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z",
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/company/innowinc",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/channel/UCO2AgQJ10EezwkBFUyMbf6Q",
    path: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
  },
] as const;

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="dark relative overflow-hidden text-foreground"
      style={{
        background:
          "linear-gradient(180deg, oklch(0.36 0.075 170) 0%, oklch(0.29 0.06 176) 100%)",
      }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_0.9fr]">
          {/* Brand + mission */}
          <div>
            <Brand />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Boosting &amp; optimizing the restaurant business for you. MIA is
              the autonomous marketing layer of the Innowi platform — one system
              from order to outreach to attributed revenue.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {SOCIALS.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.name}
                  className="grid size-9 place-items-center rounded-full border border-border/60 text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:bg-brand/5 hover:text-primary"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="size-4"
                    aria-hidden
                  >
                    <path d={s.path} />
                  </svg>
                </a>
              ))}
            </div>

            <address className="mt-5 space-y-1 text-xs not-italic leading-relaxed text-muted-foreground">
              <div>3240 Scott Blvd, Santa Clara, CA 95054</div>
              <div>
                <a href="tel:+15105887102" className="hover:text-foreground">
                  (510) 588-7102
                </a>{" "}
                ·{" "}
                <a
                  href="mailto:info@innowi.com"
                  className="hover:text-foreground"
                >
                  info@innowi.com
                </a>
              </div>
            </address>
          </div>

          {/* Platform */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              {PLATFORM.map((p) => (
                <li key={p.label}>
                  <a
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-foreground"
                  >
                    {p.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* MIA Studio */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
              MIA Studio
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              {PRODUCT_LINKS.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support / legal */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
              Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
              {SUPPORT.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="https://innowi.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-foreground"
                >
                  innowi.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <span>
            &copy; {year} Innowi Inc. · ISO of Elavon, Inc., Georgia. All rights
            reserved.
          </span>
          <span className="flex items-center gap-3">
            <a href="mailto:info@innowi.com" className="hover:text-foreground">
              info@innowi.com
            </a>
            <span className="opacity-50">·</span>
            <a href="tel:+15105887102" className="hover:text-foreground">
              (510) 588-7102
            </a>
            <span className="opacity-50">·</span>
            <span>Santa Clara, CA</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
