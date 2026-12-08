"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** A small admin action: optional confirm, POST to the proxy, then refresh the page. */
export function AdminButton({
  path,
  body = {},
  label,
  confirm,
  variant = "emerald",
}: {
  path: string;
  body?: Record<string, unknown>;
  label: string;
  confirm?: string;
  variant?: "emerald" | "gold" | "outline";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/proxy/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not do that.");
    router.refresh();
  }

  const cls =
    variant === "gold"
      ? "btn-gold"
      : variant === "outline"
        ? "btn-outline"
        : "btn-emerald";
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        onClick={run}
        disabled={busy}
        className={`${cls} px-3.5 py-2 text-sm disabled:opacity-60`}
      >
        {busy ? "Saving…" : label}
      </button>
      {error && <span className="text-xs text-[#A3271B]">{error}</span>}
    </span>
  );
}
