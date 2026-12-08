import Link from "next/link";
import { apiGet, formatRs, RateQuote } from "@/lib/api";
import { Logo } from "./Logo";
import { MobileNav } from "./MobileNav";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/invest", label: "Invest" },
  { href: "/verify", label: "Verify gold" },
  { href: "/sale-points", label: "Sale points" },
  { href: "/become-a-worker", label: "Become a worker" },
];

export async function SiteHeader() {
  const rate = await apiGet<RateQuote>("/gold-rate", 60);

  const live = (
    <span className="flex items-center gap-2 font-semibold text-gold-light">
      <span
        className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#3DDC97]"
        aria-hidden="true"
      />
      Live gold rate
    </span>
  );
  const items = rate
    ? [
        live,
        <span key="24">24K {formatRs(rate.perGram["24K"].buy)} / gram</span>,
        <span key="22">22K {formatRs(rate.perGram["22K"].buy)} / gram</span>,
        <span key="21">21K {formatRs(rate.perGram["21K"].buy)} / gram</span>,
        <span key="18">18K {formatRs(rate.perGram["18K"].buy)} / gram</span>,
        <span key="tola">24K {formatRs(rate.perTola24k.buy)} / tola</span>,
        <span key="qr">Every piece comes with its own QR certificate</span>,
        <span key="inv">Invest online from 100 mg</span>,
      ]
    : [
        live,
        <span key="upd">Rate is being updated</span>,
        <span key="qr">Every piece comes with its own QR certificate</span>,
        <span key="inv">Invest online from 100 mg</span>,
      ];

  return (
    <>
      {/* Announcement bar — scrolls continuously, pauses on hover */}
      <div className="marquee overflow-hidden bg-emerald-deep text-[13px] text-emerald-soft">
        <div className="marquee-track flex w-max">
          {[0, 1, 2, 3].map((copy) => (
            <div
              key={copy}
              className="flex shrink-0 items-center gap-8 py-2 pr-8"
              aria-hidden={copy > 0 ? true : undefined}
            >
              {items.map((it, i) => (
                <span
                  key={i}
                  className="flex items-center gap-8 whitespace-nowrap"
                >
                  {it}
                  <span className="text-gold" aria-hidden="true">
                    ◆
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-sand/70 bg-white/90 backdrop-blur-md">
        <div className="container-site flex h-[72px] items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="Dubai Emirate Gold home"
            className="shrink-0"
          >
            <Logo height={50} />
          </Link>

          <nav
            aria-label="Main"
            className="hidden items-center gap-1 text-[15px] font-medium lg:flex"
          >
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="group relative rounded-md px-3 py-2 text-ink transition-colors hover:text-emerald"
              >
                {n.label}
                <span className="absolute inset-x-3 bottom-1 h-0.5 origin-left scale-x-0 bg-gold transition-transform duration-300 group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <Link
              href="/login"
              className="rounded-full border-[1.5px] border-emerald px-5 py-2 text-sm font-semibold text-emerald transition-colors hover:bg-emerald hover:text-white"
            >
              Log in
            </Link>
            <Link
              href="/sign-up"
              className="rounded-full border-[1.5px] border-gold bg-emerald px-5 py-2 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
            >
              Sign up
            </Link>
          </div>

          <MobileNav links={NAV} />
        </div>
      </header>
    </>
  );
}
