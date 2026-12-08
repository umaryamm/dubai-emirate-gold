import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { Reveal } from "@/components/Reveal";
import { formatRs } from "@/lib/api";
import { getMe, Me } from "@/lib/server";

export const metadata: Metadata = { title: "My account" };
export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<Me["role"], string> = {
  CUSTOMER: "Customer",
  INVESTOR: "Investor",
  WORKER: "Worker",
  ADMIN: "Admin",
  STAFF: "Staff",
};
const RANK_LABEL = {
  WORKER: "Worker",
  HEAD: "Head",
  SUPER_MANAGER: "Super Manager",
} as const;

function Tile({
  href,
  title,
  line,
}: {
  href: string;
  title: string;
  line: string;
}) {
  return (
    <Link href={href} className="lift card group block">
      <span className="flex items-center justify-between font-semibold">
        {title}
        <span
          aria-hidden="true"
          className="text-gold transition-transform group-hover:translate-x-1"
        >
          →
        </span>
      </span>
      <span className="mt-1 block text-sm text-muted">{line}</span>
    </Link>
  );
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: { welcome?: string };
}) {
  const me = await getMe();
  if (!me) redirect("/login?next=/account");

  const firstName = me.fullName.split(" ")[0];
  const wp = me.workerProfile;
  const host = headers().get("host") ?? "localhost:3000";
  const proto = process.env.NODE_ENV === "production" ? "https" : "http";
  const referralLink = wp
    ? `${proto}://${host}/sign-up?ref=${wp.referralCode}`
    : "";

  return (
    <section className="container-site py-10">
      {searchParams.welcome && (
        <p className="mb-6 rounded-lg bg-[#E3F1E8] px-4 py-3 text-sm font-medium text-[#1E7A4C]">
          Your account is ready. Welcome to Dubai Emirate Gold.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">{ROLE_LABEL[me.role]} account</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-emerald">
            Hello, {firstName}
          </h1>
        </div>
        <form action="/api/auth/logout" method="post">
          <button className="btn-outline py-2.5">Log out</button>
        </form>
      </div>

      {/* ───── Worker ───── */}
      {wp && (
        <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <div className="rounded-2xl bg-emerald p-7 text-emerald-soft">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm">Your rank</p>
                  <p className="font-serif text-3xl font-semibold text-gold-light">
                    {RANK_LABEL[wp.rank]}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    wp.status === "ACTIVE"
                      ? "bg-[#E3F1E8] text-[#1E7A4C]"
                      : "bg-[#FBEFD9] text-[#9A5B00]"
                  }`}
                >
                  {wp.status === "ACTIVE"
                    ? "Active"
                    : wp.status === "SUSPENDED"
                      ? "Suspended"
                      : "Not active yet"}
                </span>
              </div>

              <p className="mt-6 text-sm">
                {wp._count.teamMembers} of 5 workers in your team
              </p>
              <div className="mt-2 h-2.5 rounded-full bg-emerald-line">
                <div
                  className="h-2.5 rounded-full bg-gold transition-all duration-700"
                  style={{ width: `${(wp._count.teamMembers / 5) * 100}%` }}
                />
              </div>

              {wp.status === "INACTIVE" && (
                <div className="mt-6 rounded-xl border border-gold/40 bg-black/15 p-4 text-sm">
                  <p className="font-semibold text-white">
                    Activate your worker account
                  </p>
                  <p className="mt-1">
                    Make your minimum gold purchase to activate your referral
                    code and start earning commission.
                  </p>
                  <Link href="/shop" className="btn-gold mt-4 py-2.5 text-sm">
                    Make your purchase
                  </Link>
                </div>
              )}
              {wp.onWaitingList && (
                <p className="mt-4 rounded-lg bg-black/15 p-3 text-sm">
                  Your city is full right now. You are on the waiting list, and
                  we will let you know when a place opens.
                </p>
              )}
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="card h-full">
              <p className="text-sm text-muted">Your referral code</p>
              <p className="mt-1 font-brand text-2xl font-bold text-gold-text">
                {wp.referralCode}
              </p>
              {wp.status !== "ACTIVE" && (
                <p className="mt-1 text-xs text-muted">
                  It starts working once your account is active.
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <CopyButton
                  text={referralLink}
                  label="Copy link"
                  className="btn-emerald py-2.5 text-sm"
                />
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Join Dubai Emirate Gold with my code ${wp.referralCode}: ${referralLink}`)}`}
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
      )}

      {/* ───── Investor ───── */}
      {me.investorWallet && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Reveal>
            <div className="card">
              <p className="text-sm text-muted">Gold balance</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-emerald">
                {Number(me.investorWallet.goldGrams).toFixed(3)} g
              </p>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="card">
              <p className="text-sm text-muted">Cash balance</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-emerald">
                {formatRs(me.investorWallet.cashBalance)}
              </p>
            </div>
          </Reveal>
        </div>
      )}

      {/* ───── Shortcuts ───── */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {wp && (
          <Tile
            href="/worker"
            title="Worker dashboard"
            line="Sales, earnings, payouts and your team"
          />
        )}
        {me.role === "ADMIN" && (
          <Tile
            href="/admin/payments"
            title="Admin"
            line="Payments, payouts and orders"
          />
        )}
        <Tile
          href="/shop"
          title="Shop gold"
          line="Bars, coins and jewellery at the live rate"
        />
        <Tile
          href="/account/gold"
          title="My Gold"
          line="Your products, certificates and transfers"
        />
        <Tile
          href="/account/orders"
          title="My orders"
          line="Track payments and deliveries"
        />
        <Tile
          href="/verify"
          title="Verify gold"
          line="Check any product by its serial or QR"
        />
      </div>

      {/* ───── Profile ───── */}
      <div className="card mt-8">
        <h2 className="font-serif text-xl font-semibold text-emerald">
          Profile
        </h2>
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          {[
            ["Name", me.fullName],
            ["Mobile", me.mobile],
            ["Email", me.email ?? "—"],
            [
              "Date of birth",
              new Date(me.dateOfBirth).toLocaleDateString("en-PK", {
                day: "numeric",
                month: "long",
                year: "numeric",
              }),
            ],
            ["City", `${me.area}, ${me.city}, ${me.province}`],
            ["Address", me.address],
            ...(wp?.experience ? [["Experience", wp.experience]] : []),
          ].map(([k, v]) => (
            <div
              key={k}
              className="flex justify-between gap-4 border-b border-[#F0EADB] pb-2"
            >
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
