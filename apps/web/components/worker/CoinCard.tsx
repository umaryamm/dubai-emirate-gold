"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import type { SalePoint, WorkerDashboard } from "@/lib/api";

type Coin = WorkerDashboard["coins"][number];

const REQUEST_LABEL = {
  REQUESTED: "Requested · we will contact you",
  DISPATCHED: "Sent to you",
  COLLECTED: "Collected",
  REJECTED: "Request declined · contact support",
} as const;

/** The worker's joining coin: kept by the company until they ask for it. */
export function CoinCard({
  coin,
  salePoints,
  defaultAddress,
  defaultCity,
}: {
  coin: Coin;
  salePoints: SalePoint[];
  defaultAddress: string;
  defaultCity: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [address, setAddress] = useState(defaultAddress);
  const [city, setCity] = useState(defaultCity);
  const [salePointId, setSalePointId] = useState(salePoints[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pending = coin.request?.status === "REQUESTED";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/proxy/worker/coins/${coin.id}/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        method === "DELIVERY"
          ? { deliveryMethod: method, address, city }
          : { deliveryMethod: method, salePointId },
      ),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not send your request.");
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="card">
      <div className="flex items-start gap-4">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-gold-heading bg-gold-metal font-brand text-[10px] font-bold text-[#4A3708]"
        >
          24K
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{coin.name}</p>
          <p className="text-xs text-muted">
            Serial {coin.serialNumber} · registered in your name
          </p>
          <p
            className={`mt-1 text-sm font-semibold ${coin.inCompanyCustody ? "text-gold-text" : "text-[#1E7A4C]"}`}
          >
            {coin.inCompanyCustody
              ? pending
                ? REQUEST_LABEL.REQUESTED
                : "Kept safely by the company"
              : coin.request
                ? REQUEST_LABEL[coin.request.status]
                : "Handed over to you"}
          </p>
        </div>
      </div>

      {coin.inCompanyCustody && !pending && !open && (
        <button
          onClick={() => setOpen(true)}
          className="btn-outline mt-4 w-full"
        >
          Request my coin
        </button>
      )}

      {open && (
        <form
          onSubmit={submit}
          className="mt-4 space-y-3 rounded-xl border-[1.5px] border-sand p-4"
        >
          {error && (
            <p role="alert" className="text-sm text-[#A3271B]">
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            {(["DELIVERY", "PICKUP"] as const).map((m) => (
              <button
                type="button"
                key={m}
                disabled={m === "PICKUP" && salePoints.length === 0}
                onClick={() => setMethod(m)}
                aria-pressed={method === m}
                className={`rounded-lg border-2 p-2.5 text-sm font-semibold disabled:opacity-50 ${method === m ? "border-gold bg-gold/10" : "border-sand"}`}
              >
                {m === "DELIVERY" ? "Deliver to me" : "Collect from sale point"}
              </button>
            ))}
          </div>
          {method === "DELIVERY" ? (
            <>
              <label htmlFor={`addr-${coin.id}`} className="sr-only">
                Address
              </label>
              <input
                id={`addr-${coin.id}`}
                className="input"
                required
                minLength={5}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Complete address"
              />
              <label htmlFor={`city-${coin.id}`} className="sr-only">
                City
              </label>
              <input
                id={`city-${coin.id}`}
                className="input"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
              />
            </>
          ) : (
            <select
              aria-label="Sale point"
              className="input"
              value={salePointId}
              onChange={(e) => setSalePointId(e.target.value)}
            >
              {salePoints.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}, {sp.city.name}
                </option>
              ))}
            </select>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="btn-gold flex-1 disabled:opacity-60"
            >
              {busy ? "Sending…" : "Send request"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-outline"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
