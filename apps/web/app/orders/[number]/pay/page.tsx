import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PayOrder } from "@/components/orders/PayOrder";
import type { Order } from "@/lib/api";
import { apiAuthGet, getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Pay for your order" };
export const dynamic = "force-dynamic";

export default async function PayOrderPage({
  params,
}: {
  params: { number: string };
}) {
  const me = await getMe();
  if (!me)
    redirect(`/login?next=/orders/${encodeURIComponent(params.number)}/pay`);

  const order = await apiAuthGet<Order>(
    `/orders/${encodeURIComponent(params.number)}`,
  );
  if (!order) notFound();
  if (order.status !== "PENDING_PAYMENT")
    redirect(
      order.type === "WORKER_ACTIVATION" ? "/worker" : "/account/orders",
    );

  return (
    <section className="container-site py-10">
      <h1 className="section-title mb-8 text-emerald">
        {order.type === "WORKER_ACTIVATION"
          ? "Pay your joining amount"
          : "Pay for your order"}
      </h1>
      <PayOrder order={order} />
    </section>
  );
}
