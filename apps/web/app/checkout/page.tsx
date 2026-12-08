import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";
import { apiGet, Product, SalePoint } from "@/lib/api";
import { getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: { product?: string; qty?: string };
}) {
  const slug = searchParams.product ?? "";
  const me = await getMe();
  if (!me)
    redirect(`/login?next=${encodeURIComponent(`/checkout?product=${slug}`)}`);

  const [product, salePoints] = await Promise.all([
    slug
      ? apiGet<Product>(`/products/${encodeURIComponent(slug)}`, 0)
      : Promise.resolve(null),
    apiGet<SalePoint[]>("/sale-points", 300),
  ]);

  if (!product || product.lock.locked || !product.price) {
    return (
      <section className="container-site py-16 text-center">
        <h1 className="section-title text-emerald">
          This product can&apos;t be bought right now
        </h1>
        <p className="mt-3 text-muted">
          {product?.lock.message ??
            "It may be out of stock or not available yet."}
        </p>
        <Link href="/shop" className="btn-gold mt-6">
          Back to the shop
        </Link>
      </section>
    );
  }

  const qty = Math.min(5, Math.max(1, Number(searchParams.qty) || 1));

  return (
    <section className="container-site py-10">
      <h1 className="section-title mb-8 text-emerald">Checkout</h1>
      <CheckoutFlow
        product={product}
        initialQty={qty}
        salePoints={salePoints ?? []}
        defaultAddress={`${me.address}, ${me.area}`}
        defaultCity={me.city}
      />
    </section>
  );
}
