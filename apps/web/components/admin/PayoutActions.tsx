"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PayoutActions({
  id,
  status,
  amount,
}: {
  id: string;
  status: "REQUESTED" | "APPROVED";
  amount: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function call(
    action: "approve" | "paid" | "reject",
    body: object = {},
  ) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/proxy/admin/payouts/${id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not update this payout.");
    router.refresh();
  }

  const rs = `Rs ${Number(amount).toLocaleString("en-PK")}`;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        {status === "REQUESTED" && (
          <button
            disabled={busy}
            onClick={() =>
              window.confirm(`Approve payout of ${rs}?`) && call("approve")
            }
            className="btn-emerald px-3.5 py-2 text-sm disabled:opacity-60"
          >
            Approve
          </button>
        )}
        {status === "APPROVED" && (
          <button
            disabled={busy}
            onClick={() => {
              const ref = window.prompt(
                `Enter the transfer reference for ${rs}:`,
              );
              if (ref && ref.trim().length >= 3)
                call("paid", { reference: ref.trim() });
            }}
            className="btn-gold px-3.5 py-2 text-sm disabled:opacity-60"
          >
            Mark paid
          </button>
        )}
        <button
          disabled={busy}
          onClick={() =>
            window.confirm(
              `Reject this payout? ${rs} goes back to the worker's available balance.`,
            ) && call("reject")
          }
          className="btn-outline px-3.5 py-2 text-sm disabled:opacity-60"
        >
          Reject
        </button>
      </div>
      {error && <p className="text-xs text-[#A3271B]">{error}</p>}
    </div>
  );
}
