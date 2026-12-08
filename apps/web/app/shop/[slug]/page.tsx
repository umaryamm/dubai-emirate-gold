import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GoldShape } from "@/components/GoldShape";
import { Reveal } from "@/components/Reveal";
import { apiGet, CATEGORY_LABEL, formatRs, Product } from "@/lib/api";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const p = await apiGet<Product>(
    `/products/${encodeURIComponent(params.slug)}`,
    30,
  );
  return { title: p?.name ?? "Product" };
}

export default async function ProductPage({
  params,
}: {
  params: { slug: string };
}) {
  const p = await apiGet<Product>(
    `/products/${encodeURIComponent(params.slug)}`,
    30,
  );
  if (!p) notFound();

  const specs: [string, string][] = [
    ["Weight", `${Number(p.weightGrams)} g`],
    ["Purity", `${p.purity} fine`],
    ["Karat", `${p.karat}K`],
    ...(p.dimensions
      ? ([["Dimensions", p.dimensions]] as [string, string][])
      : []),
    ...(p.manufacturer
      ? ([["Made by", p.manufacturer]] as [string, string][])
      : []),
    ["Certificate", "Included, with its own QR code"],
  ];

  return (
    <section className="container-site py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="mb-6 text-[13px] text-muted">
        <Link href="/" className="text-muted hover:text-emerald">
          Home
        </Link>{" "}
        /{" "}
        <Link
          href={`/shop?category=${p.category}`}
          className="text-muted hover:text-emerald"
        >
          {CATEGORY_LABEL[p.category]}
        </Link>{" "}
        / {p.name}
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <Reveal variant="left">
          <div className="sheen flex h-[380px] items-center justify-center rounded-2xl border-[1.5px] border-sand bg-white md:h-[460px]">
            {p.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.images[0]}
                alt={p.name}
                className="h-full w-full object-contain p-8"
              />
            ) : (
              <div className="animate-float">
                <GoldShape category={p.category} size={1.8} />
              </div>
            )}
          </div>
        </Reveal>

        <Reveal variant="right" delay={100}>
          <span className="inline-block rounded-full bg-[#E3F1E8] px-3 py-1 text-xs font-bold text-[#1E7A4C]">
            Verified with QR code
          </span>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-emerald md:text-5xl">
            {p.name}
          </h1>
          <p className="mt-2 text-muted">
            {p.karat}K · {p.purity} fine ·{" "}
            {p.inStock > 0 ? `${p.inStock} in stock` : "Out of stock"}
          </p>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="font-serif text-4xl font-semibold text-gold-text">
              {formatRs(p.price)}
            </span>
            <span className="text-sm text-muted">
              at today&apos;s live rate
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            Delivery, service charges and taxes are added at checkout.
          </p>

          {p.lock.locked ? (
            <p className="mt-6 rounded-xl bg-[#F6EEDB] p-4 text-center font-semibold text-gold-text">
              {p.lock.message ?? "Coming Soon"}
            </p>
          ) : (
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/checkout?product=${p.slug}`}
                className="btn-gold px-10 py-3.5"
              >
                Buy now
              </Link>
              <Link href="/sale-points" className="btn-outline py-3.5">
                Find it at a sale point
              </Link>
            </div>
          )}

          {p.description && (
            <p className="mt-8 leading-relaxed text-ink/80">{p.description}</p>
          )}

          <dl className="card mt-8 p-0">
            <div className="px-6 pb-1 pt-4 font-serif text-xl font-semibold text-emerald">
              Specifications
            </div>
            {specs.map(([k, v]) => (
              <div
                key={k}
                className="flex justify-between gap-4 border-t border-[#F0EADB] px-6 py-3 text-sm"
              >
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
