"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatRs } from "@/lib/api";

/** Shown on an unpaid order to an active worker with enough available earnings. */
export function PayWithEarnings({
  number,
  total,
  available,
}: {
  number: string;
  total: string;
  available: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enough = available >= Number(total);

  async function pay() {
    if (
      !window.confirm(
        `Pay ${formatRs(total)} for ${number} from your earnings?`,
      )
    )
      return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/proxy/orders/${number}/pay-with-earnings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not pay with earnings.");
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-[#F6EEDB] px-3 py-2.5">
      <span className="text-sm text-gold-text">
        Available earnings: <b>{formatRs(available)}</b>
      </span>
      <button
        onClick={pay}
        disabled={busy || !enough}
        className="btn-emerald px-4 py-2 text-sm disabled:opacity-50"
      >
        {busy
          ? "Paying…"
          : enough
            ? "Pay with my earnings"
            : "Not enough earnings"}
      </button>
      {error && <p className="w-full text-xs text-[#A3271B]">{error}</p>}
    </div>
  );
}
