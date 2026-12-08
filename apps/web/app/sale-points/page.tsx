import type { Metadata } from "next";
import { Reveal } from "@/components/Reveal";
import { apiGet, SalePoint } from "@/lib/api";

export const metadata: Metadata = { title: "Sale points" };

export default async function SalePointsPage() {
  const points = (await apiGet<SalePoint[]>("/sale-points", 300)) ?? [];
  const cities = Array.from(new Set(points.map((p) => p.city.name)));

  return (
    <section className="container-site py-12">
      <Reveal variant="blur" className="max-w-xl">
        <p className="eyebrow">Visit us</p>
        <h1 className="section-title mt-2 text-emerald">Sale points</h1>
        <p className="mt-3 text-muted">
          See our gold in person and buy it at the counter, or collect an online
          order.
        </p>
      </Reveal>

      {points.length === 0 ? (
        <p className="card mt-10 text-center text-muted">
          Our sale points will be listed here soon.
        </p>
      ) : (
        cities.map((city) => (
          <div key={city} className="mt-10">
            <h2 className="font-serif text-2xl font-semibold text-emerald">
              {city}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {points
                .filter((p) => p.city.name === city)
                .map((p, i) => (
                  <Reveal key={p.id} delay={i * 80} variant="zoom">
                    <article className="lift card h-full">
                      <h3 className="text-lg font-semibold">{p.name}</h3>
                      <p className="mt-1 text-sm text-muted">{p.address}</p>
                      {p.hours && <p className="mt-2 text-sm">{p.hours}</p>}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name} ${p.address} ${p.city.name}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-emerald px-4 py-2 text-sm"
                        >
                          Directions
                        </a>
                        {p.phone && (
                          <a
                            href={`tel:${p.phone}`}
                            className="btn-outline px-4 py-2 text-sm"
                          >
                            Call
                          </a>
                        )}
                        {p.whatsapp && (
                          <a
                            href={`https://wa.me/${p.whatsapp.replace(/[^\d]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-outline px-4 py-2 text-sm"
                          >
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </article>
                  </Reveal>
                ))}
            </div>
          </div>
        ))
      )}
    </section>
  );
}
