import type { Metadata } from 'next';
import Link from 'next/link';
import { ProductCard } from '@/components/ProductCard';
import { apiGet, Category, CATEGORY_LABEL, Product } from '@/lib/api';

export const metadata: Metadata = { title: 'Shop' };

const TABS: Category[] = ['BAR', 'COIN', 'JEWELLERY'];

export default async function ShopPage({ searchParams }: { searchParams: { category?: string } }) {
  const category = TABS.includes(searchParams.category as Category) ? (searchParams.category as Category) : 'BAR';
  const products = (await apiGet<Product[]>(`/products?category=${category}`, 30)) ?? [];

  return (
    <section className="container-site py-8 md:py-10">
      <p className="mb-2.5 text-[13px] text-muted">Home / Shop / {CATEGORY_LABEL[category]}</p>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="section-title text-emerald">{CATEGORY_LABEL[category]}</h1>
          <p className="mt-1.5 text-muted">
            Prices follow the live rate. Delivery, service charges and taxes are added at checkout.
          </p>
        </div>
        <nav aria-label="Categories" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link
              key={t}
              href={`/shop?category=${t}`}
              aria-current={t === category ? 'page' : undefined}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                t === category ? 'bg-emerald text-white' : 'border-[1.5px] border-sand text-ink'
              }`}
            >
              {CATEGORY_LABEL[t]}
            </Link>
          ))}
        </nav>
      </div>

      {products.length === 0 ? (
        <p className="card text-center text-muted">No products in this category yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}
