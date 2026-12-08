"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CountUp } from "@/components/CountUp";

const MIN_GRAMS = 0.1;
const AMOUNT_CHIPS = [10000, 50000, 100000, 500000];
const GRAM_CHIPS = [0.1, 1, 5, 11.664];

export function InvestCalculator({
  buy24,
  sell24,
}: {
  buy24: number | null;
  sell24: number | null;
}) {
  const [mode, setMode] = useState<"amount" | "grams">("amount");
  const [amount, setAmount] = useState(50000);
  const [grams, setGrams] = useState(1);

  const result = useMemo(() => {
    if (!buy24 || !sell24) return null;
    const g = mode === "amount" ? amount / buy24 : grams;
    const cost = mode === "amount" ? amount : grams * buy24;
    return { grams: g, cost, sellBack: g * sell24 };
  }, [mode, amount, grams, buy24, sell24]);

  const tooSmall = result ? result.grams < MIN_GRAMS : false;

  return (
    <div className="grid gap-6 rounded-2xl bg-white p-6 text-ink shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)] md:grid-cols-[1.1fr_1fr] md:p-8">
      <div>
        <div
          role="tablist"
          aria-label="Calculate by"
          className="inline-flex rounded-full bg-cream p-1"
        >
          {[
            { id: "amount", label: "I want to spend" },
            { id: "grams", label: "I want gold" },
          ].map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={mode === t.id}
              onClick={() => setMode(t.id as "amount" | "grams")}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                mode === t.id
                  ? "bg-emerald text-white"
                  : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {mode === "amount" ? (
          <div className="mt-6">
            <label
              htmlFor="calc-amount"
              className="text-sm font-medium text-muted"
            >
              Amount in rupees
            </label>
            <div className="mt-1 font-serif text-4xl font-semibold text-emerald">
              Rs {amount.toLocaleString("en-PK")}
            </div>
            <input
              id="calc-amount"
              type="range"
              min={5000}
              max={1000000}
              step={5000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="mt-4 w-full"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {AMOUNT_CHIPS.map((v) => (
                <button
                  key={v}
                  onClick={() => setAmount(v)}
                  className={`chip ${amount === v ? "border-gold bg-gold/15 text-gold-text" : "border-sand text-muted hover:border-gold"}`}
                >
                  Rs {v.toLocaleString("en-PK")}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <label
              htmlFor="calc-grams"
              className="text-sm font-medium text-muted"
            >
              Gold in grams (24K)
            </label>
            <div className="mt-1 font-serif text-4xl font-semibold text-emerald">
              {grams.toFixed(3)} g
            </div>
            <input
              id="calc-grams"
              type="range"
              min={0.1}
              max={100}
              step={0.1}
              value={grams}
              onChange={(e) => setGrams(Number(e.target.value))}
              className="mt-4 w-full"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {GRAM_CHIPS.map((v) => (
                <button
                  key={v}
                  onClick={() => setGrams(v)}
                  className={`chip ${grams === v ? "border-gold bg-gold/15 text-gold-text" : "border-sand text-muted hover:border-gold"}`}
                >
                  {v === 11.664 ? "1 tola" : `${v} g`}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between rounded-xl bg-emerald p-6 text-white">
        {result ? (
          <dl className="space-y-4">
            <div>
              <dt className="text-sm text-emerald-soft">
                {mode === "amount" ? "You get" : "You pay"}
              </dt>
              <dd className="font-serif text-3xl font-semibold text-gold-light">
                {mode === "amount" ? (
                  <CountUp value={result.grams} decimals={3} suffix=" g" />
                ) : (
                  <CountUp value={result.cost} prefix="Rs " />
                )}
              </dd>
            </div>
            <div className="border-t border-emerald-line pt-4">
              <dt className="text-sm text-emerald-soft">
                If you sell it back today
              </dt>
              <dd className="text-xl font-semibold">
                <CountUp value={result.sellBack} prefix="Rs " />
              </dd>
            </div>
            {tooSmall && (
              <p className="text-sm text-gold-light">
                The minimum purchase is {MIN_GRAMS * 1000} mg.
              </p>
            )}
          </dl>
        ) : (
          <p className="text-emerald-soft">
            The calculator works once today&apos;s rate is set.
          </p>
        )}
        <Link href="/invest" className="btn-gold mt-6 w-full">
          Start investing
        </Link>
        <p className="mt-3 text-xs text-emerald-soft/80">
          At today&apos;s live 24K rate. The final price is locked when you
          confirm.
        </p>
      </div>
    </div>
  );
}
