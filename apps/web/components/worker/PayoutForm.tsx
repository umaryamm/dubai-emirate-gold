"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { formatRs } from "@/lib/api";

export function PayoutForm({
  available,
  minPayout,
  disabledReason,
}: {
  available: number;
  minPayout: number;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(Math.floor(available)));
  const [method, setMethod] = useState("JAZZCASH");
  const [accountInfo, setAccountInfo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const n = Number(amount);
    if (!n || n < minPayout)
      return setError(`The minimum payout is ${formatRs(minPayout)}.`);
    if (n > available)
      return setError("That is more than your available balance.");
    setBusy(true);
    const res = await fetch("/api/proxy/worker/payouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: n, method, accountInfo }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not request the payout.");
    setDone(true);
    setOpen(false);
    router.refresh();
  }

  if (disabledReason)
    return <p className="mt-3 text-xs text-muted">{disabledReason}</p>;
  if (done)
    return (
      <p className="mt-3 rounded-lg bg-[#E3F1E8] px-3 py-2 text-sm font-medium text-[#1E7A4C]">
        Payout requested. We&apos;ll let you know when it&apos;s sent.
      </p>
    );

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        disabled={available < minPayout}
        className="btn-gold mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        Request payout
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 space-y-3 rounded-xl border-[1.5px] border-sand p-4"
    >
      {error && (
        <p role="alert" className="text-sm font-medium text-[#A3271B]">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="po-amount" className="text-sm font-medium">
          Amount (Rs)
        </label>
        <input
          id="po-amount"
          type="number"
          min={minPayout}
          max={available}
          className="input"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="po-method" className="text-sm font-medium">
          Send to
        </label>
        <select
          id="po-method"
          className="input"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
        >
          <option value="JAZZCASH">JazzCash</option>
          <option value="EASYPAISA">Easypaisa</option>
          <option value="BANK_TRANSFER">Bank account</option>
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="po-acc" className="text-sm font-medium">
          {method === "BANK_TRANSFER"
            ? "IBAN and account title"
            : "Account number and name"}
        </label>
        <input
          id="po-acc"
          className="input"
          required
          minLength={6}
          value={accountInfo}
          onChange={(e) => setAccountInfo(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="btn-gold flex-1 disabled:opacity-60"
        >
          {busy ? "Sending…" : "Request"}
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
  );
}
