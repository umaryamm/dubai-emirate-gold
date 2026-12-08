"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { GoldShape } from "@/components/GoldShape";
import { formatRs, Order, Product, SalePoint } from "@/lib/api";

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

const STEPS = ["Delivery", "Payment", "Done"];

async function post<T>(
  url: string,
  body: unknown,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return res.ok
    ? { ok: true, data }
    : { ok: false, error: data.error ?? "Something went wrong. Try again." };
}

function useCountdown(until: string | null) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!until) return;
    const tick = () =>
      setLeft(
        Math.max(
          0,
          Math.floor((new Date(until).getTime() - Date.now()) / 1000),
        ),
      );
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [until]);
  return left;
}

export function CheckoutFlow({
  product,
  initialQty,
  salePoints,
  defaultAddress,
  defaultCity,
}: {
  product: Product;
  initialQty: number;
  salePoints: SalePoint[];
  defaultAddress: string;
  defaultCity: string;
}) {
  const [step, setStep] = useState(0);
  const [qty, setQty] = useState(initialQty);
  const [delivery, setDelivery] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [address, setAddress] = useState(defaultAddress);
  const [city, setCity] = useState(defaultCity);
  const [salePointId, setSalePointId] = useState(salePoints[0]?.id ?? "");
  const [order, setOrder] = useState<Order | null>(null);
  const [method, setMethod] = useState<Method>("JAZZCASH");
  const [accountNumber, setAccountNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const left = useCountdown(order?.priceLockedUntil ?? null);
  const estimate = useMemo(
    () => (product.price ? Number(product.price) * qty : null),
    [product.price, qty],
  );
  const maxQty = Math.min(5, Math.max(1, product.inStock));

  async function createOrder(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const r = await post<Order>("/api/proxy/orders", {
      productSlug: product.slug,
      quantity: qty,
      deliveryMethod: delivery,
      ...(delivery === "DELIVERY" ? { address, city } : { salePointId }),
    });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setOrder(r.data);
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitPayment(e: FormEvent) {
    e.preventDefault();
    if (!order) return;
    setError(null);
    setBusy(true);
    const r = await post<Order>(`/api/proxy/orders/${order.number}/payment`, {
      method,
      accountNumber,
      transactionId,
    });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setOrder(r.data);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function cancelOrder() {
    if (!order) return;
    setBusy(true);
    await post(`/api/proxy/orders/${order.number}/cancel`, {});
    setBusy(false);
    setOrder(null);
    setStep(0);
  }

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const expired = step === 1 && order !== null && left === 0;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        {/* Step indicator */}
        <ol
          className="mb-8 flex items-center gap-3"
          aria-label="Checkout steps"
        >
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-500 ${
                  i < step
                    ? "border-gold bg-gold text-night"
                    : i === step
                      ? "border-gold bg-emerald text-gold-light scale-110"
                      : "border-sand bg-white text-muted"
                }`}
                aria-current={i === step ? "step" : undefined}
              >
                {i < step ? "✓" : i + 1}
              </span>
              <span
                className={`text-sm font-semibold ${i <= step ? "text-emerald" : "text-muted"}`}
              >
                {s}
              </span>
              {i < STEPS.length - 1 && (
                <span className="h-0.5 flex-1 overflow-hidden rounded bg-sand">
                  <span
                    className="block h-full bg-gold transition-all duration-700"
                    style={{ width: i < step ? "100%" : "0%" }}
                  />
                </span>
              )}
            </li>
          ))}
        </ol>

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-lg bg-[#FBE7E5] px-4 py-3 text-sm font-medium text-[#A3271B]"
          >
            {error}
          </p>
        )}

        {/* ───── Step 1: delivery ───── */}
        {step === 0 && (
          <form onSubmit={createOrder} className="card space-y-6 p-6 md:p-8">
            <h2 className="font-serif text-2xl font-semibold text-emerald">
              How do you want to receive it?
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  id: "DELIVERY" as const,
                  title: "Deliver to my address",
                  line: "Insured delivery to your door",
                },
                {
                  id: "PICKUP" as const,
                  title: "Collect from a sale point",
                  line: salePoints.length
                    ? "No delivery charge"
                    : "No sale points open yet",
                },
              ].map((o) => (
                <button
                  type="button"
                  key={o.id}
                  disabled={o.id === "PICKUP" && salePoints.length === 0}
                  onClick={() => setDelivery(o.id)}
                  aria-pressed={delivery === o.id}
                  className={`rounded-xl border-2 p-4 text-left transition-all disabled:opacity-50 ${
                    delivery === o.id
                      ? "border-gold bg-gold/10"
                      : "border-sand hover:border-gold/60"
                  }`}
                >
                  <span className="block font-semibold">{o.title}</span>
                  <span className="block text-sm text-muted">{o.line}</span>
                </button>
              ))}
            </div>

            {delivery === "DELIVERY" ? (
              <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="co-address" className="text-sm font-medium">
                    Complete address
                  </label>
                  <input
                    id="co-address"
                    className="input"
                    required
                    minLength={5}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="co-city" className="text-sm font-medium">
                    City
                  </label>
                  <input
                    id="co-city"
                    className="input"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-3">
                {salePoints.map((sp) => (
                  <label
                    key={sp.id}
                    className={`flex cursor-pointer gap-3 rounded-xl border-2 p-4 ${salePointId === sp.id ? "border-gold bg-gold/10" : "border-sand"}`}
                  >
                    <input
                      type="radio"
                      name="sp"
                      className="mt-1 accent-gold"
                      checked={salePointId === sp.id}
                      onChange={() => setSalePointId(sp.id)}
                    />
                    <span>
                      <span className="block font-semibold">{sp.name}</span>
                      <span className="block text-sm text-muted">
                        {sp.address}, {sp.city.name}
                      </span>
                      {sp.hours && (
                        <span className="block text-xs text-muted">
                          {sp.hours}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="co-qty" className="text-sm font-medium">
                Quantity
              </label>
              <div className="flex w-fit items-center rounded-lg border border-[#D8CDAE] bg-white">
                <button
                  type="button"
                  aria-label="One less"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="h-11 w-11 text-lg font-semibold text-emerald"
                >
                  −
                </button>
                <input
                  id="co-qty"
                  readOnly
                  value={qty}
                  className="w-12 border-x border-[#D8CDAE] py-2.5 text-center font-semibold"
                />
                <button
                  type="button"
                  aria-label="One more"
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  className="h-11 w-11 text-lg font-semibold text-emerald"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="btn-gold w-full py-3.5 disabled:opacity-60"
            >
              {busy ? "Locking your price…" : "Continue to payment"}
            </button>
            <p className="text-center text-xs text-muted">
              Your price is locked for 15 minutes once you continue.
            </p>
          </form>
        )}

        {/* ───── Step 2: payment ───── */}
        {step === 1 && order && (
          <form onSubmit={submitPayment} className="card space-y-6 p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl font-semibold text-emerald">
                Pay {formatRs(order.total)}
              </h2>
              <span
                className={`rounded-full px-3 py-1.5 text-sm font-bold tabular-nums ${left < 120 ? "bg-[#FBE7E5] text-[#A3271B]" : "bg-[#F6EEDB] text-gold-text"}`}
              >
                Price locked {mm}:{ss}
              </span>
            </div>

            {expired ? (
              <div className="rounded-xl bg-[#FBE7E5] p-4 text-sm text-[#A3271B]">
                The price lock has ended. Start again to get today&apos;s price.
                <button
                  type="button"
                  onClick={cancelOrder}
                  className="btn-outline mt-3 w-full"
                >
                  Start again
                </button>
              </div>
            ) : (
              <>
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
                    <b className="text-gold-light">{formatRs(order.total)}</b>{" "}
                    to:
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
                      <dd className="font-semibold text-white">
                        {order.number}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-sm">
                    2. Enter the details from your receipt below.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="co-acc" className="text-sm font-medium">
                      Your account or mobile number
                    </label>
                    <input
                      id="co-acc"
                      className="input"
                      required
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="03XX XXXXXXX"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="co-tid" className="text-sm font-medium">
                      Transaction ID
                    </label>
                    <input
                      id="co-tid"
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
                <button
                  type="button"
                  onClick={cancelOrder}
                  disabled={busy}
                  className="w-full text-sm font-semibold text-muted hover:text-ink"
                >
                  Cancel this order
                </button>
              </>
            )}
          </form>
        )}

        {/* ───── Step 3: done ───── */}
        {step === 2 && order && (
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
              We&apos;re checking your payment for order{" "}
              <b className="text-ink">{order.number}</b>. You&apos;ll get an SMS
              when it&apos;s confirmed, and your gold will be registered in your
              name.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/account/orders" className="btn-emerald">
                Track my order
              </Link>
              <Link href="/shop" className="btn-outline">
                Keep shopping
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ───── Summary ───── */}
      <aside className="card lg:sticky lg:top-24">
        <h2 className="font-serif text-xl font-semibold text-emerald">
          Order summary
        </h2>
        <div className="mt-4 flex items-center gap-4 border-b border-[#F0EADB] pb-4">
          <div className="flex h-16 w-20 items-center justify-center rounded-lg bg-[#FBF6EA]">
            <GoldShape category={product.category} size={0.45} />
          </div>
          <div>
            <p className="font-semibold">{product.name}</p>
            <p className="text-sm text-muted">
              Qty {order ? order.items.length : qty} · {product.karat}K
            </p>
          </div>
        </div>
        <dl className="mt-3 space-y-2 text-sm">
          {order ? (
            <>
              {[
                ["Product price", order.subtotal],
                ["Delivery charges", order.deliveryCharge],
                ["Service charges", order.serviceCharge],
                ["Tax", order.tax],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-muted">{k}</dt>
                  <dd>{formatRs(v)}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t-[1.5px] border-sand pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd className="text-emerald">{formatRs(order.total)}</dd>
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between">
                <dt className="text-muted">Product price</dt>
                <dd>{formatRs(estimate)}</dd>
              </div>
              <p className="pt-2 text-xs text-muted">
                Delivery, service charges and taxes are added on the next step.
              </p>
            </>
          )}
        </dl>
      </aside>
    </div>
  );
}
