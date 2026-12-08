"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { formatRs, Order } from "@/lib/api";

/** Company accounts customers pay into. Replace with the client's real details. */
const PAY_TO = {
  JAZZCASH: {
    label: "JazzCash",
    lines: [
      ["Account number", "[JAZZCASH NUMBER]"],
      ["Account title", "[ACCOUNT TITLE]"],
    ],
  },
  EASYPAISA: {
    label: "Easypaisa",
    lines: [
      ["Account number", "[EASYPAISA NUMBER]"],
      ["Account title", "[ACCOUNT TITLE]"],
    ],
  },
  BANK_TRANSFER: {
    label: "Bank transfer",
    lines: [
      ["Bank", "[BANK NAME]"],
      ["Account title", "[ACCOUNT TITLE]"],
      ["IBAN", "[IBAN]"],
    ],
  },
} as const;
type Method = keyof typeof PAY_TO;

/** Pay for an order that already exists (e.g. the worker joining order). */
export function PayOrder({ order }: { order: Order }) {
  const [method, setMethod] = useState<Method>("JAZZCASH");
  const [accountNumber, setAccountNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(
    order.payments.some((p) => p.status === "PENDING"),
  );
  const [left, setLeft] = useState(0);

  useEffect(() => {
    const tick = () =>
      setLeft(
        Math.max(
          0,
          Math.floor(
            (new Date(order.priceLockedUntil).getTime() - Date.now()) / 1000,
          ),
        ),
      );
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [order.priceLockedUntil]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch(`/api/proxy/orders/${order.number}/payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, accountNumber, transactionId }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok)
      return setError(data.error ?? "Could not submit your payment.");
    setDone(true);
  }

  const isJoining = order.type === "WORKER_ACTIVATION";

  if (done) {
    return (
      <div className="card space-y-4 p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E3F1E8]">
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#1E7A4C"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <h2 className="font-serif text-3xl font-semibold text-emerald">
          Payment received
        </h2>
        <p className="text-muted">
          We&apos;re checking your payment for{" "}
          <b className="text-ink">{order.number}</b>.
          {isJoining
            ? " Your worker account will be activated as soon as it is confirmed."
            : " You will get an SMS when it is confirmed."}
        </p>
        <Link
          href={isJoining ? "/worker" : "/account/orders"}
          className="btn-emerald"
        >
          {isJoining ? "Back to my dashboard" : "Track my order"}
        </Link>
      </div>
    );
  }

  if (left === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="font-semibold text-[#A3271B]">
          The price lock for this order has ended.
        </p>
        <p className="mt-1 text-sm text-muted">
          Start again to get today&apos;s price.
        </p>
        <Link href={isJoining ? "/worker" : "/shop"} className="btn-gold mt-4">
          Start again
        </Link>
      </div>
    );
  }

  const rows: [string, string][] = [
    [isJoining ? "Coin price" : "Product price", order.subtotal],
    ...(Number(order.jobFileCharge) > 0
      ? ([["Job file charges", order.jobFileCharge]] as [string, string][])
      : []),
    ...(Number(order.deliveryCharge) > 0
      ? ([["Delivery charges", order.deliveryCharge]] as [string, string][])
      : []),
    ...(Number(order.serviceCharge) > 0
      ? ([["Service charges", order.serviceCharge]] as [string, string][])
      : []),
    ...(Number(order.tax) > 0
      ? ([["Tax", order.tax]] as [string, string][])
      : []),
  ];

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
      <form onSubmit={submit} className="card space-y-6 p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-emerald">
            Pay {formatRs(order.total)}
          </h2>
          <span
            className={`rounded-full px-3 py-1.5 text-sm font-bold tabular-nums ${left < 120 ? "bg-[#FBE7E5] text-[#A3271B]" : "bg-[#F6EEDB] text-gold-text"}`}
          >
            Price locked {String(Math.floor(left / 60)).padStart(2, "0")}:
            {String(left % 60).padStart(2, "0")}
          </span>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-[#FBE7E5] px-4 py-3 text-sm font-medium text-[#A3271B]"
          >
            {error}
          </p>
        )}

        <div
          role="radiogroup"
          aria-label="Payment method"
          className="grid gap-2 sm:grid-cols-3"
        >
          {(Object.keys(PAY_TO) as Method[]).map((m) => (
            <button
              type="button"
              role="radio"
              aria-checked={method === m}
              key={m}
              onClick={() => setMethod(m)}
              className={`rounded-xl border-2 p-3 text-center font-semibold transition-all ${method === m ? "border-gold bg-gold/10" : "border-sand hover:border-gold/60"}`}
            >
              {PAY_TO[m].label}
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-emerald p-5 text-emerald-soft">
          <p className="text-sm">
            1. Send exactly{" "}
            <b className="text-gold-light">{formatRs(order.total)}</b> to:
          </p>
          <dl className="mt-3 space-y-1.5 text-sm">
            {PAY_TO[method].lines.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt>{k}</dt>
                <dd className="font-semibold text-white">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4">
              <dt>Reference</dt>
              <dd className="font-semibold text-white">{order.number}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm">
            2. Enter the details from your receipt below.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="po-acc" className="text-sm font-medium">
              Your account or mobile number
            </label>
            <input
              id="po-acc"
              className="input"
              required
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="03XX XXXXXXX"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="po-tid" className="text-sm font-medium">
              Transaction ID
            </label>
            <input
              id="po-tid"
              className="input uppercase"
              required
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="From your receipt"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="btn-gold w-full py-3.5 disabled:opacity-60"
        >
          {busy ? "Submitting…" : "I have paid"}
        </button>
      </form>

      <aside className="card lg:sticky lg:top-24">
        <h2 className="font-serif text-xl font-semibold text-emerald">
          {isJoining ? "Worker joining" : "Order summary"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {order.items.map((i) => i.product.name).join(", ")}
        </p>
        <dl className="mt-4 space-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between">
              <dt className="text-muted">{k}</dt>
              <dd>{formatRs(v)}</dd>
            </div>
          ))}
          <div className="flex justify-between border-t-[1.5px] border-sand pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd className="text-emerald">{formatRs(order.total)}</dd>
          </div>
        </dl>
        {isJoining && (
          <p className="mt-4 rounded-lg bg-cream p-3 text-xs text-muted">
            Your coin is registered in your name and kept safely by the company.
            You can request it any time from your worker dashboard.
          </p>
        )}
      </aside>
    </div>
  );
}
