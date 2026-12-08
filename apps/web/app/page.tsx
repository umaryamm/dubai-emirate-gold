import Link from "next/link";
import { GoldShape } from "@/components/GoldShape";
import { HeroRateCard } from "@/components/home/HeroRateCard";
import { HowItWorks } from "@/components/home/HowItWorks";
import { InvestCalculator } from "@/components/home/InvestCalculator";
import { QrVisual } from "@/components/home/QrVisual";
import { Parallax } from "@/components/Parallax";
import { Reveal } from "@/components/Reveal";
import { VerifyForm } from "@/components/VerifyForm";
import { apiGet, Category, RateQuote } from "@/lib/api";

const TRUST = [
  {
    title: "QR on every piece",
    line: "Check any product in seconds",
    icon: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3M21 14v7h-7v-3",
  },
  {
    title: "Recorded ownership",
    line: "Your gold is registered to you",
    icon: "M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7l8-4zM8.5 12l2.5 2.5 4.5-5",
  },
  {
    title: "Live pricing",
    line: "Fair rate, updated through the day",
    icon: "M4 19h16M6 15l4-5 3 3 5-7",
  },
  {
    title: "Sale points",
    line: "See it and buy it in person",
    icon: "M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12zM12 11.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  },
];

const CATEGORIES: { category: Category; title: string; line: string }[] = [
  {
    category: "BAR",
    title: "Gold Bars",
    line: "1 g to 1 kg · 24K · 999.9 fine",
  },
  {
    category: "COIN",
    title: "Gold Coins",
    line: "Collectible and investment coins",
  },
  {
    category: "JEWELLERY",
    title: "Jewellery",
    line: "Rings, bangles and sets · 22K and 21K",
  },
];

const FAQ = [
  {
    q: "How do I know my gold is original?",
    a: "Every bar, coin and piece of jewellery has its own QR code and serial number. Scan it or enter the number on our Verify page to see its details and confirm it is registered with us.",
  },
  {
    q: "What is included in the price?",
    a: "Product prices follow the live gold rate plus making charges. Delivery charges, service charges and taxes are shown separately at checkout before you pay.",
  },
  {
    q: "Can I sell my gold back?",
    a: "Yes. Online investors can sell any part of their gold balance at the live buy-back rate shown on the site, and the money goes to their wallet.",
  },
  {
    q: "What is the smallest amount I can invest?",
    a: "You can start with 100 mg of 24K gold, bought at the live rate.",
  },
  {
    q: "How do I give or sell my gold to someone else?",
    a: "Open the item in My Gold, tap Transfer and enter the new owner’s mobile number. You both confirm with a one-time code, and ownership moves to their name.",
  },
];

function Icon({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={d} />
    </svg>
  );
}

export default async function HomePage() {
  const rate = await apiGet<RateQuote>("/gold-rate", 60);
  const buy24 = rate ? Number(rate.perGram["24K"].buy) : null;
  const sell24 = rate ? Number(rate.perGram["24K"].sell) : null;

  return (
    <>
      {/* ───── Hero ───── */}
      <section className="relative isolate overflow-hidden bg-night text-white">
        <Parallax speed={0.35} scale={0.12} className="absolute inset-0 -z-10">
          <video
            className="h-full w-full object-cover"
            src="/hero.mp4"
            poster="/hero.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
          />
        </Parallax>
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-night/80 to-night/40"
          aria-hidden="true"
        />

        <div className="container-site grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.15fr_1fr]">
          <Parallax speed={0.18} fade>
            <p className="eyebrow rise" style={{ animationDelay: "50ms" }}>
              Gold bars · Gold coins · Jewellery
            </p>
            <h1
              className="rise mt-4 font-serif text-4xl font-semibold leading-[1.08] md:text-6xl"
              style={{ animationDelay: "150ms" }}
            >
              <span className="gold-shimmer">Original gold.</span>
              <br />
              <span className="text-white">Verified ownership.</span>
            </h1>
            <p
              className="rise mt-5 max-w-lg text-lg text-[#EDE6D6]"
              style={{ animationDelay: "300ms" }}
            >
              Every piece carries its own QR code and is registered in your
              name. Buy in store or online, or invest from 100 mg.
            </p>
            <div
              className="rise mt-8 flex flex-wrap gap-3.5"
              style={{ animationDelay: "450ms" }}
            >
              <Link href="/shop" className="btn-gold">
                Shop gold
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/verify" className="btn-ghost-gold">
                Verify your gold
              </Link>
            </div>
          </Parallax>

          <Parallax speed={0.08}>
            <div className="rise" style={{ animationDelay: "600ms" }}>
              <HeroRateCard rate={rate} />
            </div>
          </Parallax>
        </div>
      </section>

      {/* ───── Trust strip ───── */}
      <section className="border-b border-sand bg-white">
        <div className="container-site grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {TRUST.map((t, i) => (
            <Reveal
              key={t.title}
              delay={i * 90}
              className="flex items-start gap-3"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald text-gold-light">
                <Icon d={t.icon} className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-semibold">{t.title}</span>
                <span className="block text-sm text-muted">{t.line}</span>
              </span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ───── Categories ───── */}
      <section className="bg-emerald text-white">
        <div className="container-site py-16 md:py-20">
          <Reveal variant="blur" className="mx-auto max-w-xl text-center">
            <p className="eyebrow">Shop</p>
            <h2 className="section-title mt-2 text-gold-light">
              Choose your gold
            </h2>
            <p className="mt-3 text-emerald-soft">
              Priced at the live rate. Every piece comes with a certificate.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {CATEGORIES.map((c, i) => (
              <Reveal key={c.category} delay={i * 120} variant="zoom">
                <Link
                  href={`/shop?category=${c.category}`}
                  className="lift sheen group block rounded-xl border-2 border-sand bg-white p-7 text-center text-ink"
                >
                  <div className="flex h-32 items-center justify-center">
                    <div
                      className="animate-float"
                      style={{ animationDelay: `${i * 0.6}s` }}
                    >
                      <GoldShape category={c.category} />
                    </div>
                  </div>
                  <h3 className="mt-4 font-serif text-2xl font-semibold text-gold-heading">
                    {c.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted">{c.line}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald">
                    Browse {c.title.toLowerCase()}
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-300 group-hover:translate-x-1.5"
                    >
                      →
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───── How it works ───── */}
      <section className="container-site py-16 md:py-20">
        <Reveal variant="blur" className="mx-auto max-w-xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="section-title mt-2 text-emerald">
            From purchase to proof, in four steps
          </h2>
        </Reveal>
        <HowItWorks />
      </section>

      {/* ───── Verify ───── */}
      <section className="bg-white">
        <div className="container-site grid items-center gap-12 py-16 md:grid-cols-2 md:py-20">
          <Reveal variant="left">
            <QrVisual />
          </Reveal>
          <Reveal delay={150} variant="right">
            <p className="eyebrow">Verify</p>
            <h2 className="section-title mt-2 text-emerald">
              Is your gold genuine? Check it now.
            </h2>
            <p className="mb-6 mt-3 text-muted">
              Scan the QR code with your phone camera, or type the serial or
              certificate number. You&apos;ll see the product&apos;s details and
              whether it is registered with us.
            </p>
            <VerifyForm />
          </Reveal>
        </div>
      </section>

      {/* ───── Invest calculator ───── */}
      <section className="bg-emerald-deep text-white">
        <div className="container-site py-16 md:py-20">
          <Reveal variant="blur" className="mx-auto mb-10 max-w-xl text-center">
            <p className="eyebrow">Invest</p>
            <h2 className="section-title mt-2 text-gold-light">
              See what your money buys today
            </h2>
            <p className="mt-3 text-emerald-soft">
              Buy gold online from 100 mg, hold it in your gold wallet, and sell
              it back whenever you want.
            </p>
          </Reveal>
          <Reveal delay={120} variant="zoom">
            <InvestCalculator buy24={buy24} sell24={sell24} />
          </Reveal>
        </div>
      </section>

      {/* ───── Worker ───── */}
      <section className="container-site py-16 md:py-20">
        <Reveal variant="blur">
          <div className="sheen grid items-center gap-8 overflow-hidden rounded-2xl border-2 border-gold/50 bg-[#F6EEDB] p-8 md:grid-cols-[1.3fr_1fr] md:p-12">
            <div>
              <p className="eyebrow text-gold-text">Become a worker</p>
              <h2 className="section-title mt-2 text-emerald">
                Earn commission on every sale you make
              </h2>
              <p className="mt-3 text-muted">
                Get your own referral code. Every first sale through your code
                is counted in your name.
              </p>
              <Link href="/become-a-worker" className="btn-emerald mt-6">
                Learn more <span aria-hidden="true">→</span>
              </Link>
            </div>
            <dl className="grid grid-cols-2 gap-4">
              {[
                ["1%", "on your own sales"],
                ["0.2%", "on your team's sales"],
                ["5", "workers in your team"],
                ["24/7", "earnings dashboard"],
              ].map(([n, l]) => (
                <div key={l} className="rounded-xl bg-white p-4 text-center">
                  <dt className="font-serif text-3xl font-semibold text-gold-text">
                    {n}
                  </dt>
                  <dd className="text-sm text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </section>

      {/* ───── FAQ ───── */}
      <section className="bg-white">
        <div className="mx-auto max-w-3xl px-5 py-16 md:px-8 md:py-20">
          <Reveal className="text-center">
            <p className="eyebrow">Questions</p>
            <h2 className="section-title mt-2 text-emerald">Good to know</h2>
          </Reveal>
          <div className="mt-10 divide-y divide-sand rounded-xl border-[1.5px] border-sand">
            {FAQ.map((f, i) => (
              <Reveal key={f.q} delay={i * 60} variant="left">
                <details className="group px-6 py-5">
                  <summary className="flex items-center justify-between gap-4 font-semibold">
                    {f.q}
                    <span
                      className="faq-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-xl text-emerald transition-transform duration-300"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-muted">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
