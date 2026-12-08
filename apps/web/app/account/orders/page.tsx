import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Reveal } from "@/components/Reveal";
import { PayWithEarnings } from "@/components/worker/PayWithEarnings";
import {
  formatDate,
  formatRs,
  Order,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  WorkerDashboard,
} from "@/lib/api";
import { apiAuthGet, getMe } from "@/lib/server";

export const metadata: Metadata = { title: "My orders" };
export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  AWAITING_CONFIRMATION: "bg-[#FBEFD9] text-[#9A5B00]",
  PENDING_PAYMENT: "bg-[#FBEFD9] text-[#9A5B00]",
  PAID: "bg-[#E3F1E8] text-[#1E7A4C]",
  PROCESSING: "bg-[#E3F1E8] text-[#1E7A4C]",
  SHIPPED: "bg-[#E6F1FB] text-[#0C447C]",
  READY_FOR_PICKUP: "bg-[#E6F1FB] text-[#0C447C]",
  DELIVERED: "bg-[#E3F1E8] text-[#1E7A4C]",
  CANCELLED: "bg-[#EEEDE8] text-[#55625A]",
  REFUNDED: "bg-[#EEEDE8] text-[#55625A]",
};

export default async function OrdersPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/account/orders");
  const [orders, worker] = await Promise.all([
    apiAuthGet<Order[]>("/orders").then((o) => o ?? []),
    me.role === "WORKER"
      ? apiAuthGet<WorkerDashboard>("/worker/dashboard")
      : Promise.resolve(null),
  ]);
  const canPayWithEarnings = worker?.status === "ACTIVE";

  return (
    <section className="container-site py-10">
      <Link href="/account" className="text-sm font-semibold">
        ← My account
      </Link>
      <h1 className="section-title mt-3 text-emerald">My orders</h1>

      {orders.length === 0 ? (
        <div className="card mt-8 text-center">
          <p className="text-muted">You haven&apos;t placed any orders yet.</p>
          <Link href="/shop" className="btn-gold mt-4">
            Shop gold
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((o, i) => {
            const pay = o.payments[0];
            const waitingCheck =
              o.status === "PENDING_PAYMENT" && pay?.status === "PENDING";
            return (
              <Reveal key={o.id} delay={i * 60}>
                <article className="card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{o.number}</p>
                      <p className="text-sm text-muted">
                        {formatDate(o.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[o.status]}`}
                    >
                      {waitingCheck
                        ? "Checking your payment"
                        : ORDER_STATUS_LABEL[o.status]}
                    </span>
                  </div>
                  <ul className="mt-4 space-y-1 text-sm">
                    {o.items.map((it, j) => (
                      <li key={j} className="flex justify-between gap-4">
                        <span>
                          {it.product.name}
                          {it.item &&
                            o.status !== "PENDING_PAYMENT" &&
                            o.status !== "CANCELLED" && (
                              <span className="text-muted">
                                {" "}
                                · {it.item.serialNumber}
                              </span>
                            )}
                        </span>
                        <span>{formatRs(it.unitPrice)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EADB] pt-3 text-sm">
                    <span className="text-muted">
                      {o.deliveryMethod === "COMPANY_CUSTODY"
                        ? "Kept safely by the company"
                        : o.deliveryMethod === "PICKUP"
                          ? `Collect from ${o.salePoint?.name ?? "sale point"}`
                          : `Deliver to ${o.city ?? ""}`}
                      {pay &&
                        (pay.method === "CASH_ON_DELIVERY"
                          ? " · Cash on delivery"
                          : ` · Paid by ${PAYMENT_METHOD_LABEL[pay.method] ?? pay.method}`)}
                    </span>
                    <span className="font-semibold">
                      Total {formatRs(o.total)}
                    </span>
                  </div>
                  {o.status === "AWAITING_CONFIRMATION" && (
                    <p className="mt-3 rounded-lg bg-cream px-3 py-2 text-xs text-muted">
                      We&apos;ll call you on your registered number to confirm
                      this order before it is sent.
                    </p>
                  )}
                  {o.status === "PENDING_PAYMENT" &&
                    !pay &&
                    new Date(o.priceLockedUntil) > new Date() && (
                      <Link
                        href={`/orders/${o.number}/pay`}
                        className="btn-gold mt-3 px-4 py-2 text-sm"
                      >
                        Pay now
                      </Link>
                    )}
                  {canPayWithEarnings &&
                    o.status === "PENDING_PAYMENT" &&
                    !pay &&
                    new Date(o.priceLockedUntil) > new Date() && (
                      <PayWithEarnings
                        number={o.number}
                        total={o.total}
                        available={Number(worker!.wallet.available)}
                      />
                    )}
                  {o.type === "WORKER_ACTIVATION" && (
                    <p className="mt-3 rounded-lg bg-[#F6EEDB] px-3 py-2 text-xs font-semibold text-gold-text">
                      This purchase activates your worker account once it is
                      paid.
                    </p>
                  )}
                </article>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
