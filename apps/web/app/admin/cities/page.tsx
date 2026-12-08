import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminButton } from "@/components/admin/AdminButton";
import { apiAuthGet, getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Cities · Admin" };
export const dynamic = "force-dynamic";

interface CityRow {
  id: string;
  name: string;
  province: string;
  maxWorkers: number;
  registrationOpen: boolean;
  waitingListMode: boolean;
  lockedAt: string | null;
  workers: number;
  active: number;
  jobsConfirmed: number;
}

export default async function AdminCitiesPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/admin/cities");
  if (me.role !== "ADMIN") notFound();

  const cities = (await apiAuthGet<CityRow[]>("/admin/cities")) ?? [];

  return (
    <section className="container-site py-10">
      <p className="eyebrow">Admin</p>
      <h1 className="section-title mt-1 text-emerald">Cities</h1>
      <p className="mt-2 max-w-3xl text-sm text-muted">
        Locking a city closes worker registration there. Every worker in that
        city with a complete team of 5 gets &ldquo;Job confirmed&rdquo;, and
        held commission moves to the normal holding period.
      </p>

      <div className="mt-6 overflow-x-auto rounded-xl border-[1.5px] border-sand bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-cream text-xs text-muted">
            <tr>
              {[
                "City",
                "Workers",
                "Active",
                "Jobs confirmed",
                "Registration",
                "",
              ].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cities.map((c) => (
              <tr key={c.id} className="border-t border-[#F0EADB]">
                <td className="px-4 py-3">
                  <span className="font-semibold">{c.name}</span>
                  <span className="block text-xs text-muted">{c.province}</span>
                </td>
                <td className="px-4 py-3">
                  {c.workers} / {c.maxWorkers}
                </td>
                <td className="px-4 py-3">{c.active}</td>
                <td className="px-4 py-3">{c.jobsConfirmed}</td>
                <td className="px-4 py-3">
                  {c.lockedAt ? (
                    <span className="rounded-full bg-[#F6EEDB] px-2.5 py-0.5 text-xs font-bold text-gold-text">
                      Locked {new Date(c.lockedAt).toLocaleDateString("en-PK")}
                    </span>
                  ) : c.registrationOpen ? (
                    <span className="rounded-full bg-[#E3F1E8] px-2.5 py-0.5 text-xs font-bold text-[#1E7A4C]">
                      Open
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#EEEDE8] px-2.5 py-0.5 text-xs font-bold text-muted">
                      Closed
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {c.lockedAt ? (
                    <AdminButton
                      path={`admin/cities/${c.id}/unlock`}
                      label="Unlock"
                      variant="outline"
                      confirm={`Unlock ${c.name}? Registration opens again and new commission is held until the next lock.`}
                    />
                  ) : (
                    <AdminButton
                      path={`admin/cities/${c.id}/lock`}
                      label="Lock city"
                      variant="gold"
                      confirm={`Lock ${c.name}? Registration closes, workers with a complete team get "Job confirmed", and their held commission is released.`}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
