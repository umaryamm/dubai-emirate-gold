import type { Category } from '@/lib/api';

/** Drawn stand-in shown until real product photos are uploaded. */
export function GoldShape({ category, size = 1 }: { category: Category; size?: number }) {
  if (category === 'BAR') {
    return (
      <div
        aria-hidden="true"
        style={{ width: 150 * size, height: 62 * size, clipPath: 'polygon(12% 0, 88% 0, 100% 100%, 0 100%)' }}
        className="flex items-center justify-center bg-gold-metal text-xs font-bold tracking-wider text-[#4A3708]"
      >
        999.9
      </div>
    );
  }
  if (category === 'COIN') {
    return (
      <div
        aria-hidden="true"
        style={{ width: 92 * size, height: 92 * size }}
        className="flex items-center justify-center rounded-full border-[6px] border-gold-heading bg-gold-metal font-brand text-sm font-bold text-[#4A3708]"
      >
        24K
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      style={{ width: 84 * size, height: 84 * size, borderWidth: 13 * size }}
      className="rounded-full border-gold-metal"
    />
  );
}
