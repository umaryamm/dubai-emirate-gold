import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { apiGet } from "@/lib/api";
import { getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Create your account" };

const BENEFITS = {
  CUSTOMER: [
    "Every product registered in your name",
    "Verify and transfer your gold anytime",
    "Track your orders and certificates",
  ],
  INVESTOR: [
    "Buy gold online from 100 mg",
    "Sell back at the live rate whenever you want",
    "See your gold balance and profit at a glance",
  ],
  WORKER: [
    "Your own referral code",
    "1% on your sales, 0.2% on your team’s sales",
    "A team of up to 5 workers",
  ],
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: { type?: string; ref?: string };
}) {
  if (await getMe()) redirect("/account");

  const t = searchParams.type?.toUpperCase();
  const initialType = t === "INVESTOR" || t === "WORKER" ? t : "CUSTOMER";
  const cities =
    (await apiGet<{ id: string; name: string; province: string }[]>(
      "/cities",
      300,
    )) ?? [];

  return (
    <section className="container-site grid items-start gap-8 py-10 lg:grid-cols-[1fr_380px]">
      <SignUpForm
        initialType={initialType}
        initialRef={searchParams.ref?.toUpperCase() ?? ""}
        cities={cities}
      />
      <aside className="rounded-2xl bg-emerald p-7 text-emerald-soft lg:sticky lg:top-24">
        <h2 className="font-serif text-2xl font-semibold text-gold-light">
          Why open an account
        </h2>
        {(["CUSTOMER", "INVESTOR", "WORKER"] as const).map((k) => (
          <div key={k} className="mt-5">
            <p className="text-sm font-semibold uppercase tracking-wider text-white">
              {k.toLowerCase()}
            </p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {BENEFITS[k].map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="text-gold" aria-hidden="true">
                    ◆
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="mt-6 rounded-lg border border-emerald-line p-3 text-xs">
          Your mobile number is checked with a one-time code. We never ask for
          your password by phone or WhatsApp.
        </p>
      </aside>
    </section>
  );
}
