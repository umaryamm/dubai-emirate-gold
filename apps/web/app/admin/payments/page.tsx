import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PaymentActions } from "@/components/admin/PaymentActions";
import { formatRs, PAYMENT_METHOD_LABEL } from "@/lib/api";
import { apiAuthGet, getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Payments · Admin" };
export const dynamic = "force-dynamic";

interface AdminPayment {
  id: string;
  method: string;
  accountNumber: string | null;
  transactionId: string | null;
  amount: string;
  status: "PENDING" | "CONFIRMED" | "FAILED";
  createdAt: string;
  confirmedAt: string | null;
  order: {
    number: string;
    type: "PURCHASE" | "WORKER_ACTIVATION";
    total: string;
    deliveryMethod: string;
    user: { fullName: string; mobile: string };
    items: { product: { name: string } }[];
  };
}

const TABS = [
  { id: "PENDING", label: "To check" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "FAILED", label: "Rejected" },
] as const;

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const me = await getMe();
  if (!me) redirect("/login?next=/admin/payments");
  if (me.role !== "ADMIN") notFound();

  const status =
    TABS.find((t) => t.id === searchParams.status)?.id ?? "PENDING";
  const payments =
    (await apiAuthGet<AdminPayment[]>(`/admin/payments?status=${status}`)) ??
    [];

  return (
    <section className="container-site py-10">
      <p className="eyebrow">Admin</p>
      <h1 className="section-title mt-1 text-emerald">Payments</h1>
      <p className="mt-2 text-sm text-muted">
        Check each payment in the JazzCash, Easypaisa or bank account before
        confirming. Confirming registers the gold in the buyer&apos;s name.
      </p>

      <nav className="mt-6 flex gap-2" aria-label="Payment status">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/payments?status=${t.id}`}
            aria-current={t.id === status ? "page" : undefined}
            className={`chip ${t.id === status ? "border-emerald bg-emerald text-white" : "border-sand text-ink"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {payments.length === 0 ? (
        <p className="card mt-6 text-center text-muted">Nothing here.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border-[1.5px] border-sand bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-cream text-xs text-muted">
              <tr>
                {[
                  "Date",
                  "Order",
                  "Customer",
                  "Method",
                  "Paid from",
                  "Transaction ID",
                  "Amount",
                  "",
                ].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-[#F0EADB] align-top">
                  <td className="px-4 py-3 text-muted">
                    {new Date(p.createdAt).toLocaleString("en-PK", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold">{p.order.number}</span>
                    <span className="block text-xs text-muted">
                      {p.order.items.map((i) => i.product.name).join(", ")}
                    </span>
                    {p.order.type === "WORKER_ACTIVATION" && (
                      <span className="mt-1 inline-block rounded-full bg-[#F6EEDB] px-2 py-0.5 text-[11px] font-bold text-gold-text">
                        Worker activation
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {p.order.user.fullName}
                    <span className="block text-xs text-muted">
                      {p.order.user.mobile}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {PAYMENT_METHOD_LABEL[p.method] ?? p.method}
                  </td>
                  <td className="px-4 py-3">{p.accountNumber}</td>
                  <td className="px-4 py-3 font-mono">{p.transactionId}</td>
                  <td className="px-4 py-3 font-semibold">
                    {formatRs(p.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status === "PENDING" ? (
                      <PaymentActions id={p.id} orderNumber={p.order.number} />
                    ) : (
                      <span className="text-xs text-muted">
                        {p.confirmedAt
                          ? new Date(p.confirmedAt).toLocaleDateString("en-PK")
                          : ""}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
