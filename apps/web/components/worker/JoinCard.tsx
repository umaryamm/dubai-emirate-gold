"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatRs, JoiningQuote } from "@/lib/api";

/** For an inactive worker: what they pay to join, and the button to start. */
export function JoinCard({
  quote,
  onWaitingList,
}: {
  quote: JoiningQuote | null;
  onWaitingList: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (onWaitingList) {
    return (
      <div className="mt-6 rounded-xl border-2 border-gold/50 bg-[#F6EEDB] p-5">
        <p className="font-semibold">Your city is full right now</p>
        <p className="mt-1 text-sm text-muted">
          You are on the waiting list. We will let you know when a place opens.
        </p>
      </div>
    );
  }
  if (!quote) {
    return (
      <div className="mt-6 rounded-xl border-2 border-gold/50 bg-[#F6EEDB] p-5">
        <p className="font-semibold">Worker joining opens soon</p>
        <p className="mt-1 text-sm text-muted">
          We will let you know when you can complete your joining.
        </p>
      </div>
    );
  }
  if (quote.pendingOrder?.paymentSubmitted) {
    return (
      <div className="mt-6 rounded-xl border-2 border-gold/50 bg-[#F6EEDB] p-5">
        <p className="font-semibold">
          We&apos;re checking your joining payment
        </p>
        <p className="mt-1 text-sm text-muted">
          Order {quote.pendingOrder.number}. Your account will be activated as
          soon as it&apos;s confirmed.
        </p>
      </div>
    );
  }

  async function start() {
    if (quote?.pendingOrder)
      return router.push(`/orders/${quote.pendingOrder.number}/pay`);
    setBusy(true);
    setError(null);
    const res = await fetch("/api/proxy/worker/joining", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not start your joining.");
    router.push(`/orders/${data.number}/pay`);
  }

  return (
    <div className="mt-6 grid gap-5 rounded-2xl border-2 border-gold/50 bg-[#F6EEDB] p-6 md:grid-cols-[1.3fr_1fr] md:items-center">
      <div>
        <p className="eyebrow text-gold-text">Complete your joining</p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-emerald">
          Activate your worker account
        </h2>
        <p className="mt-2 text-sm text-muted">
          Your joining includes your first gold coin, registered in your name
          and kept safely by the company. You can request your coin any time.
        </p>
        <Link
          href="/terms/worker"
          className="mt-2 inline-block text-sm font-semibold"
        >
          Read the worker terms
        </Link>
      </div>
      <div className="rounded-xl bg-white p-5">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{quote.product.name}</dt>
            <dd>{formatRs(quote.coinPrice)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Job file charges</dt>
            <dd>{formatRs(quote.jobFileCharge)}</dd>
          </div>
          <div className="flex justify-between border-t-[1.5px] border-sand pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="text-emerald">{formatRs(quote.total)}</dd>
          </div>
        </dl>
        {error && <p className="mt-3 text-sm text-[#A3271B]">{error}</p>}
        <button
          onClick={start}
          disabled={busy}
          className="btn-gold mt-4 w-full disabled:opacity-60"
        >
          {busy
            ? "Locking your price…"
            : quote.pendingOrder
              ? "Continue payment"
              : "Pay and activate"}
        </button>
        <p className="mt-2 text-center text-xs text-muted">
          Coin price follows today&apos;s live gold rate.
        </p>
      </div>
    </div>
  );
}
