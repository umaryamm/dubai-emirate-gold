import Link from 'next/link';
import { formatRs, Product } from '@/lib/api';
import { GoldShape } from './GoldShape';

export function ProductCard({ product }: { product: Product }) {
  const { locked, message } = product.lock;
  return (
    <article className="card flex flex-col p-5">
      <div className={`flex h-28 items-center justify-center rounded-md bg-[#FBF6EA] ${locked ? 'opacity-55' : ''}`}>
        {product.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.images[0]} alt={product.name} className="h-full object-contain" />
        ) : (
          <GoldShape category={product.category} size={0.85} />
        )}
      </div>
      <h3 className="mt-3.5 text-base font-semibold">{product.name}</h3>
      <p className="text-[13px] text-muted">
        {product.karat}K · {product.purity} fine · {Number(product.weightGrams)} g
      </p>
      <p className="mt-1.5 font-serif text-xl font-semibold text-emerald">{formatRs(product.price)}</p>
      {locked ? (
        <p className="mt-3 rounded-md bg-[#F6EEDB] p-2.5 text-center text-[13px] font-semibold text-gold-text">
          {message ?? 'Coming Soon'}
        </p>
      ) : (
        <Link href={`/shop/${product.slug}`} className="btn-emerald mt-3.5 py-2.5">
          View and buy
        </Link>
      )}
    </article>
  );
}
