import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PayoutActions } from "@/components/admin/PayoutActions";
import { formatRs, PAYMENT_METHOD_LABEL } from "@/lib/api";
import { apiAuthGet, getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Payouts · Admin" };
export const dynamic = "force-dynamic";

interface AdminPayout {
  id: string;
  amount: string;
  method: string;
  accountInfo: string;
  status: "REQUESTED" | "APPROVED" | "PAID" | "REJECTED";
  reference: string | null;
  createdAt: string;
  paidAt: string | null;
  worker: { referralCode: string; user: { fullName: string; mobile: string } };
}

const TABS = [
  { id: "REQUESTED", label: "To approve" },
  { id: "APPROVED", label: "To pay" },
  { id: "PAID", label: "Paid" },
  { id: "REJECTED", label: "Rejected" },
] as const;

export default async function AdminPayoutsPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const me = await getMe();
  if (!me) redirect("/login?next=/admin/payouts");
  if (me.role !== "ADMIN") notFound();

  const status =
    TABS.find((t) => t.id === searchParams.status)?.id ?? "REQUESTED";
  const payouts =
    (await apiAuthGet<AdminPayout[]>(`/admin/payouts?status=${status}`)) ?? [];

  return (
    <section className="container-site py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="section-title mt-1 text-emerald">Worker payouts</h1>
        </div>
        <Link href="/admin/payments" className="text-sm font-semibold">
          Customer payments →
        </Link>
      </div>
      <p className="mt-2 text-sm text-muted">
        Approve a request, send the money, then mark it paid with the transfer
        reference.
      </p>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Payout status">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/payouts?status=${t.id}`}
            aria-current={t.id === status ? "page" : undefined}
            className={`chip ${t.id === status ? "border-emerald bg-emerald text-white" : "border-sand text-ink"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {payouts.length === 0 ? (
        <p className="card mt-6 text-center text-muted">Nothing here.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {payouts.map((p) => (
            <article
              key={p.id}
              className="card grid gap-3 p-5 md:grid-cols-[1fr_1.2fr_auto] md:items-center"
            >
              <div>
                <p className="font-serif text-2xl font-semibold text-emerald">
                  {formatRs(p.amount)}
                </p>
                <p className="text-xs text-muted">
                  {new Date(p.createdAt).toLocaleString("en-PK", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
              <div className="text-sm">
                <p className="font-medium">
                  {p.worker.user.fullName} · {p.worker.referralCode}
                </p>
                <p className="text-muted">{p.worker.user.mobile}</p>
                <p>
                  {PAYMENT_METHOD_LABEL[p.method] ?? p.method}:{" "}
                  <span className="font-mono">{p.accountInfo}</span>
                </p>
                {p.reference && <p className="text-muted">Ref {p.reference}</p>}
              </div>
              {(p.status === "REQUESTED" || p.status === "APPROVED") && (
                <PayoutActions id={p.id} status={p.status} amount={p.amount} />
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
