import type { Metadata } from 'next';
import { GoldShape } from '@/components/GoldShape';
import { VerifyForm } from '@/components/VerifyForm';
import { API_URL, formatDate, VerifyResult } from '@/lib/api';

export const metadata: Metadata = { title: 'Verify your gold' };
export const dynamic = 'force-dynamic';

async function lookup(code: string): Promise<VerifyResult | { error: string }> {
  try {
    const res = await fetch(`${API_URL}/verify/${encodeURIComponent(code)}`, { cache: 'no-store' });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      return { error: body?.message ?? 'We could not check this number right now. Try again.' };
    }
    return (await res.json()) as VerifyResult;
  } catch {
    return { error: 'We could not check this number right now. Try again.' };
  }
}

export default async function VerifyPage({ searchParams }: { searchParams: { code?: string } }) {
  const code = searchParams.code?.trim() ?? '';
  const data = code ? await lookup(code) : null;

  return (
    <section className="mx-auto max-w-4xl px-5 py-10 md:px-8">
      <div className="mb-7 text-center">
        <h1 className="section-title text-emerald">Verify your gold</h1>
        <p className="mb-5 mt-2 text-muted">Scan the QR code on your product, or enter its serial or certificate number.</p>
        <div className="mx-auto max-w-xl">
          <VerifyForm defaultValue={code} />
        </div>
      </div>

      {data && 'error' in data && <p className="card text-center text-muted">{data.error}</p>}

      {data && !('error' in data) && data.result === 'NOT_FOUND' && (
        <div className="card border-2 border-[#C9C6BB] text-center">
          <p className="font-serif text-2xl font-semibold text-muted">Not found</p>
          <p className="mt-1">{data.message}</p>
        </div>
      )}

      {data && !('error' in data) && data.result !== 'NOT_FOUND' && (
        <div className={`overflow-hidden rounded-xl border-2 bg-white ${data.result === 'VERIFIED' ? 'border-[#1E7A4C]' : 'border-[#A3271B]'}`}>
          <div className={`flex items-center gap-3.5 px-6 py-4 ${data.result === 'VERIFIED' ? 'bg-[#E3F1E8]' : 'bg-[#FBE7E5]'}`}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" strokeWidth="2" aria-hidden="true"
              stroke={data.result === 'VERIFIED' ? '#1E7A4C' : '#A3271B'}>
              <circle cx="12" cy="12" r="10" />
              {data.result === 'VERIFIED' ? <path d="M7 12.5l3.2 3.2L17 9" /> : <path d="M12 7v6M12 16.5v.5" />}
            </svg>
            <div>
              <p className={`font-serif text-2xl font-semibold ${data.result === 'VERIFIED' ? 'text-[#1E7A4C]' : 'text-[#A3271B]'}`}>
                {data.result === 'VERIFIED' ? 'Verified original' : 'Reported lost or stolen'}
              </p>
              <p className="text-sm">{data.message}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-7 p-6">
            <div className="flex h-60 flex-[1_1_240px] items-center justify-center rounded-lg bg-[#FBF6EA]">
              {data.product.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.product.image} alt={data.product.name} className="h-full object-contain" />
              ) : (
                <GoldShape category={data.product.category} size={1.2} />
              )}
            </div>
            <dl className="min-w-0 flex-[2_1_340px] text-sm">
              {[
                ['Product', data.product.name],
                ['Weight', `${Number(data.product.weightGrams)} g`],
                ['Purity', `${data.product.purity} fine · ${data.product.karat}K`],
                ['Serial number', data.serialNumber],
                ['Certificate number', data.certificateNumber],
                ['Date of first sale', data.inCompanyStock ? 'Not sold yet' : formatDate(data.firstSoldAt)],
                ['Current owner', data.owner ? `${data.owner.name} · ${data.owner.country}` : 'Dubai Emirate Gold'],
                ['Owner since', formatDate(data.owner?.since)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-[#F0EADB] py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}
