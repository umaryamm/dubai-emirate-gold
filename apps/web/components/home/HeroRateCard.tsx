"use client";

import Link from "next/link";
import { useState } from "react";
import { CountUp } from "@/components/CountUp";
import type { RateQuote } from "@/lib/api";

const KARATS = ["24K", "22K", "21K", "18K"] as const;
type Karat = (typeof KARATS)[number];
const GRAMS_PER_TOLA = 11.6638;

export function HeroRateCard({ rate }: { rate: RateQuote | null }) {
  const [karat, setKarat] = useState<Karat>("24K");
  const [unit, setUnit] = useState<"gram" | "tola">("gram");

  const factor = unit === "tola" ? GRAMS_PER_TOLA : 1;
  const buy = rate ? Number(rate.perGram[karat].buy) * factor : 0;
  const sell = rate ? Number(rate.perGram[karat].sell) * factor : 0;
  const updated = rate
    ? new Date(rate.recordedAt).toLocaleTimeString("en-PK", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="rounded-2xl border border-gold/30 bg-white/[0.06] p-6 text-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] backdrop-blur-md md:p-7">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-emerald-soft">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3DDC97] opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#3DDC97]" />
          </span>
          Live gold rate
        </div>
        {updated && (
          <span className="text-xs text-emerald-soft/80">
            Updated {updated}
          </span>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Karat"
        className="mt-5 grid grid-cols-4 gap-1 rounded-xl bg-black/30 p-1"
      >
        {KARATS.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={karat === k}
            onClick={() => setKarat(k)}
            className={`rounded-lg py-2 text-sm font-semibold transition-all ${
              karat === k
                ? "bg-gold text-night shadow"
                : "text-emerald-soft hover:text-white"
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      {rate ? (
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="text-xs text-emerald-soft">You buy at</div>
            <div className="mt-1 font-serif text-2xl font-semibold text-gold-light md:text-[28px]">
              <CountUp value={buy} prefix="Rs " />
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="text-xs text-emerald-soft">We buy back at</div>
            <div className="mt-1 font-serif text-2xl font-semibold text-white md:text-[28px]">
              <CountUp value={sell} prefix="Rs " />
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-6 rounded-xl bg-black/20 p-4 text-sm text-emerald-soft">
          The rate is being updated. Check back shortly.
        </p>
      )}

      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-emerald-soft">Price per</span>
        <div className="flex gap-1 rounded-full bg-black/30 p-1">
          {(["gram", "tola"] as const).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              aria-pressed={unit === u}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition-colors ${
                unit === u
                  ? "bg-white text-night"
                  : "text-emerald-soft hover:text-white"
              }`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link href="/shop" className="btn-gold py-2.5 text-sm">
          Buy gold
        </Link>
        <Link href="/invest" className="btn-ghost-gold py-2.5 text-sm">
          Invest from 100 mg
        </Link>
      </div>
    </div>
  );
}
