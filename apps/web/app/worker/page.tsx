import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { CountUp } from "@/components/CountUp";
import { Reveal } from "@/components/Reveal";
import { CoinCard } from "@/components/worker/CoinCard";
import { JoinCard } from "@/components/worker/JoinCard";
import { PayoutForm } from "@/components/worker/PayoutForm";
import {
  apiGet,
  CommissionRow,
  formatDate,
  formatRs,
  JoiningQuote,
  PayoutRow,
  RANK_LABEL,
  SalePoint,
  WorkerDashboard,
} from "@/lib/api";
import { apiAuthGet, getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Worker dashboard" };
export const dynamic = "force-dynamic";

const PAYOUT_STYLE: Record<PayoutRow["status"], string> = {
  REQUESTED: "bg-[#FBEFD9] text-[#9A5B00]",
  APPROVED: "bg-[#E6F1FB] text-[#0C447C]",
  PAID: "bg-[#E3F1E8] text-[#1E7A4C]",
  REJECTED: "bg-[#EEEDE8] text-[#55625A]",
};

function Stat({
  label,
  value,
  note,
  delay = 0,
}: {
  label: string;
  value: number;
  note?: string;
  delay?: number;
}) {
  return (
    <Reveal delay={delay}>
      <div className="card h-full p-5">
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1 font-serif text-2xl font-semibold text-emerald">
          <CountUp value={value} prefix="Rs " />
        </p>
        {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      </div>
    </Reveal>
  );
}

export default async function WorkerPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/worker");
  if (me.role !== "WORKER") redirect("/account");

  const [d, commissions, payouts, joining, salePoints] = await Promise.all([
    apiAuthGet<WorkerDashboard>("/worker/dashboard"),
    apiAuthGet<CommissionRow[]>("/worker/commissions"),
    apiAuthGet<PayoutRow[]>("/worker/payouts"),
    apiAuthGet<JoiningQuote | null>("/worker/joining"),
    apiGet<SalePoint[]>("/sale-points", 300),
  ]);
  if (!d) {
    return (
      <section className="container-site py-16 text-center">
        <p className="text-muted">
          We couldn&apos;t load your dashboard. Refresh the page in a moment.
        </p>
      </section>
    );
  }

  const host = headers().get("host") ?? "localhost:3000";
  const proto = process.env.NODE_ENV === "production" ? "https" : "http";
  const link = `${proto}://${host}/sign-up?ref=${d.referralCode}`;
  const available = Number(d.wallet.available);
  const nextRankText =
    d.rank === "WORKER"
      ? `${d.team.active} of 5 active workers · ${Math.max(0, 5 - d.team.active)} more to become Head`
      : d.rank === "HEAD"
        ? `${d.team.members.filter((m) => m.rank !== "WORKER").length} of 5 of your workers are Heads · all 5 to become Super Manager`
        : "Top rank reached";
  const progress =
    d.rank === "WORKER"
      ? d.team.active / 5
      : d.rank === "HEAD"
        ? d.team.members.filter((m) => m.rank !== "WORKER").length / 5
        : 1;
  const deeper = d.team.levels.filter((l) => l.level > 1);

  return (
    <section className="container-site py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Worker dashboard</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-emerald">
            Hello, {me.fullName.split(" ")[0]}
          </h1>
        </div>
        <Link href="/account" className="text-sm font-semibold">
          My account →
        </Link>
      </div>

      {d.status === "INACTIVE" && (
        <JoinCard quote={joining} onWaitingList={d.onWaitingList} />
      )}

      {/* Rank + referral */}
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Reveal>
          <div className="rounded-2xl bg-emerald p-7 text-emerald-soft">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm">Your rank</p>
                <p className="font-serif text-3xl font-semibold text-gold-light">
                  {RANK_LABEL[d.rank]}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {d.jobConfirmedAt && (
                  <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold text-night">
                    Job confirmed
                  </span>
                )}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${d.status === "ACTIVE" ? "bg-[#E3F1E8] text-[#1E7A4C]" : "bg-[#FBEFD9] text-[#9A5B00]"}`}
                >
                  {d.status === "ACTIVE" ? "Active" : "Not active yet"}
                </span>
              </div>
            </div>
            <p className="mt-6 text-sm">{nextRankText}</p>
            {!d.jobConfirmedAt && (
              <p className="mt-1 text-xs text-emerald-soft/80">
                {d.city.lockedAt
                  ? "Complete your team of 5 to get your job confirmed."
                  : `Workers with a complete team get "Job confirmed" when ${d.city.name} is locked.`}
              </p>
            )}
            <div className="mt-2 h-2.5 rounded-full bg-emerald-line">
              <div
                className="h-2.5 rounded-full bg-gold transition-all duration-1000"
                style={{ width: `${Math.min(100, progress * 100)}%` }}
              />
            </div>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="card h-full">
            <p className="text-sm text-muted">Your referral code</p>
            <p className="mt-1 font-brand text-2xl font-bold text-gold-text">
              {d.referralCode}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <CopyButton
                text={link}
                label="Copy link"
                className="btn-emerald py-2.5 text-sm"
              />
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Buy original, verified gold from Dubai Emirate Gold with my code ${d.referralCode}: ${link}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline py-2.5 text-sm"
              >
                Share on WhatsApp
              </a>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Joining coin */}
      {d.coins.length > 0 && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {d.coins.map((c) => (
            <CoinCard
              key={c.id}
              coin={c}
              salePoints={salePoints ?? []}
              defaultAddress={`${me.address}, ${me.area}`}
              defaultCity={me.city}
            />
          ))}
        </div>
      )}

      {/* Sales and earnings */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Sales today" value={Number(d.sales.today)} />
        <Stat
          label="Sales this month"
          value={Number(d.sales.month)}
          delay={80}
        />
        <Stat label="Total sales" value={Number(d.sales.total)} delay={160} />
        <Stat
          label="Total earnings"
          value={Number(d.earnings.own) + Number(d.earnings.team)}
          note={`${formatRs(d.earnings.own)} own sales (1%) · ${formatRs(d.earnings.team)} team sales (0.2%)`}
          delay={240}
        />
      </div>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1fr_2fr]">
        {/* Wallet */}
        <Reveal>
          <div className="card">
            <h2 className="font-serif text-xl font-semibold text-emerald">
              Earnings wallet
            </h2>
            <dl className="mt-3 text-sm">
              <div className="flex justify-between border-b border-[#F0EADB] py-2.5">
                <dt>
                  Pending{" "}
                  <span className="text-xs text-muted">
                    {d.city.lockedAt || d.team.active >= 5
                      ? "(available after the holding period)"
                      : `(released when your team of 5 is complete or ${d.city.name} is locked)`}
                  </span>
                </dt>
                <dd className="font-semibold">{formatRs(d.wallet.pending)}</dd>
              </div>
              <div className="flex justify-between border-b border-[#F0EADB] py-2.5">
                <dt>Available</dt>
                <dd className="font-semibold text-[#1E7A4C]">
                  {formatRs(d.wallet.available)}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt>Paid out</dt>
                <dd className="font-semibold">{formatRs(d.wallet.paidOut)}</dd>
              </div>
            </dl>
            {d.payout.target > 0 && (
              <div className="mt-3 rounded-lg bg-cream p-3">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">
                    {d.payout.unlockBy === "GRAMS"
                      ? "Gold you have sold"
                      : "Products you have sold"}
                  </span>
                  <span className="font-semibold">
                    {d.payout.unlockBy === "GRAMS"
                      ? `${Number(d.payout.sold.toFixed(3))} g of ${d.payout.target} g`
                      : `${d.payout.sold} of ${d.payout.target}`}
                  </span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-sand">
                  <div
                    className="h-2 rounded-full bg-gold transition-all duration-700"
                    style={{
                      width: `${Math.min(100, (d.payout.sold / d.payout.target) * 100)}%`,
                    }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  {d.payout.unlocked
                    ? "Payouts unlocked."
                    : d.payout.unlockBy === "GRAMS"
                      ? `Sell ${Number((d.payout.target - d.payout.sold).toFixed(3))} g more to unlock payouts.`
                      : `Sell ${d.payout.target - d.payout.sold} more to unlock payouts.`}
                </p>
              </div>
            )}
            <PayoutForm
              available={available}
              minPayout={d.minPayout}
              disabledReason={
                d.status !== "ACTIVE"
                  ? "Payouts start once your account is active."
                  : !d.payout.unlocked
                    ? d.payout.unlockBy === "GRAMS"
                      ? `Payouts unlock after you have sold ${d.payout.target} g of gold.`
                      : `Payouts unlock after you have sold ${d.payout.target} products.`
                    : available < d.minPayout
                      ? `You can request a payout from ${formatRs(d.minPayout)}.`
                      : undefined
              }
            />
            <Link href="/shop" className="btn-outline mt-2 w-full text-sm">
              Spend on products
            </Link>
          </div>
        </Reveal>

        {/* Team */}
        <Reveal delay={120}>
          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold text-emerald">
                My team · {d.team.size} of 5
              </h2>
              {deeper.length > 0 && (
                <p className="text-sm text-muted">
                  Further levels:{" "}
                  {deeper
                    .map((l) => `level ${l.level}: ${l.count}`)
                    .join(" · ")}
                </p>
              )}
            </div>
            {d.team.members.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No workers in your team yet. Share your referral link to build
                your team of 5.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="text-xs text-muted">
                    <tr>
                      {["Name", "City", "Rank", "Sales", "Their earnings"].map(
                        (h) => (
                          <th
                            key={h}
                            className="border-b-[1.5px] border-sand py-2 pr-3 font-semibold"
                          >
                            {h}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {d.team.members.map((m, i) => (
                      <tr key={i} className="border-b border-[#F0EADB]">
                        <td className="py-2.5 pr-3 font-medium">
                          {m.name}
                          {m.status !== "ACTIVE" && (
                            <span className="ml-2 text-xs text-muted">
                              (not active)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">{m.city}</td>
                        <td className="py-2.5 pr-3">{RANK_LABEL[m.rank]}</td>
                        <td className="py-2.5 pr-3">{formatRs(m.sales)}</td>
                        <td className="py-2.5 pr-3">{formatRs(m.earnings)}</td>
                      </tr>
                    ))}
                    {Array.from({
                      length: Math.max(0, 5 - d.team.members.length),
                    }).map((_, i) => (
                      <tr
                        key={`open-${i}`}
                        className="border-b border-[#F0EADB] text-muted"
                      >
                        <td className="py-2.5 pr-3" colSpan={5}>
                          Open place
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Reveal>
      </div>

      {/* History */}
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
        <div className="card">
          <h2 className="font-serif text-xl font-semibold text-emerald">
            Recent commission
          </h2>
          {!commissions?.length ? (
            <p className="mt-3 text-sm text-muted">
              Commission from your sales will show here.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F0EADB] text-sm">
              {commissions.slice(0, 10).map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span>
                    {c.kind === "OWN_SALE"
                      ? "Your sale"
                      : c.kind === "TEAM_BONUS"
                        ? "Team bonus"
                        : "Team sale"}{" "}
                    · {c.order.number}
                    <span className="block text-xs text-muted">
                      {Number(c.ratePct)}% of {formatRs(c.baseAmount)} ·{" "}
                      {c.status === "PENDING"
                        ? `available ${formatDate(c.availableAt)}`
                        : c.status.toLowerCase()}
                    </span>
                  </span>
                  <span className="font-semibold text-[#1E7A4C]">
                    +{formatRs(c.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2 className="font-serif text-xl font-semibold text-emerald">
            Payouts
          </h2>
          {!payouts?.length ? (
            <p className="mt-3 text-sm text-muted">No payouts yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F0EADB] text-sm">
              {payouts.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span>
                    {formatRs(p.amount)}
                    <span className="block text-xs text-muted">
                      {formatDate(p.createdAt)}
                      {p.reference && ` · ref ${p.reference}`}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${PAYOUT_STYLE[p.status]}`}
                  >
                    {p.status.toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
