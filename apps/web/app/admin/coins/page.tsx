import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminButton } from "@/components/admin/AdminButton";
import { RANK_LABEL, WorkerRank } from "@/lib/api";
import { apiAuthGet, getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Coin requests · Admin" };
export const dynamic = "force-dynamic";

interface CoinRequestRow {
  id: string;
  status: "REQUESTED" | "DISPATCHED" | "COLLECTED" | "REJECTED";
  deliveryMethod: "DELIVERY" | "PICKUP";
  address: string | null;
  city: string | null;
  createdAt: string;
  handledAt: string | null;
  item: { serialNumber: string; product: { name: string } };
  user: {
    fullName: string;
    mobile: string;
    workerProfile: {
      referralCode: string;
      rank: WorkerRank;
      jobConfirmedAt: string | null;
    } | null;
  };
}

const TABS = [
  { id: "REQUESTED", label: "To send" },
  { id: "DISPATCHED", label: "Sent" },
  { id: "COLLECTED", label: "Collected" },
  { id: "REJECTED", label: "Declined" },
] as const;

export default async function AdminCoinsPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const me = await getMe();
  if (!me) redirect("/login?next=/admin/coins");
  if (me.role !== "ADMIN") notFound();

  const status =
    TABS.find((t) => t.id === searchParams.status)?.id ?? "REQUESTED";
  const rows =
    (await apiAuthGet<CoinRequestRow[]>(
      `/admin/coin-requests?status=${status}`,
    )) ?? [];

  return (
    <section className="container-site py-10">
      <p className="eyebrow">Admin</p>
      <h1 className="section-title mt-1 text-emerald">Worker coin requests</h1>
      <p className="mt-2 text-sm text-muted">
        Workers&apos; joining coins are kept by the company. When a worker asks
        for theirs, send it or hand it over, then mark it here.
      </p>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Request status">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/coins?status=${t.id}`}
            aria-current={t.id === status ? "page" : undefined}
            className={`chip ${t.id === status ? "border-emerald bg-emerald text-white" : "border-sand text-ink"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="card mt-6 text-center text-muted">Nothing here.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {rows.map((r) => (
            <article
              key={r.id}
              className="card grid gap-3 p-5 md:grid-cols-[1fr_1.2fr_auto] md:items-center"
            >
              <div>
                <p className="font-semibold">{r.item.product.name}</p>
                <p className="text-xs text-muted">
                  Serial {r.item.serialNumber}
                </p>
                <p className="text-xs text-muted">
                  {new Date(r.createdAt).toLocaleString("en-PK", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
              <div className="text-sm">
                <p className="font-medium">
                  {r.user.fullName} ·{" "}
                  <a href={`tel:${r.user.mobile}`} className="font-semibold">
                    {r.user.mobile}
                  </a>
                </p>
                {r.user.workerProfile && (
                  <p className="text-muted">
                    {r.user.workerProfile.referralCode} ·{" "}
                    {RANK_LABEL[r.user.workerProfile.rank]}
                    {r.user.workerProfile.jobConfirmedAt && " · Job confirmed"}
                  </p>
                )}
                <p>
                  {r.deliveryMethod === "DELIVERY"
                    ? `Deliver to ${r.address}, ${r.city}`
                    : "Collect from sale point"}
                </p>
              </div>
              {r.status === "REQUESTED" && (
                <div className="flex flex-wrap justify-end gap-2">
                  <AdminButton
                    path={`admin/coin-requests/${r.id}`}
                    body={{
                      status:
                        r.deliveryMethod === "DELIVERY"
                          ? "DISPATCHED"
                          : "COLLECTED",
                    }}
                    label={
                      r.deliveryMethod === "DELIVERY"
                        ? "Mark sent"
                        : "Mark collected"
                    }
                    confirm="The coin leaves company custody and is handed to the worker. Continue?"
                  />
                  <AdminButton
                    path={`admin/coin-requests/${r.id}`}
                    body={{ status: "REJECTED" }}
                    label="Decline"
                    variant="outline"
                    confirm="Decline this request? The coin stays with the company."
                  />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
