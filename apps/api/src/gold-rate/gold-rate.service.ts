import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Prisma, Product } from '@prisma/client';
import { SettingsService } from '../common/settings.service';
import { PrismaService } from '../prisma/prisma.service';

const D = Prisma.Decimal;
type Decimal = Prisma.Decimal;

export const GRAMS_PER_TOLA = new D('11.6638');
const KARATS = [24, 22, 21, 18] as const;

const round2 = (d: Decimal) => d.toDecimalPlaces(2, D.ROUND_HALF_UP);

export interface RateQuote {
  source: 'FEED' | 'MANUAL' | 'OVERRIDE';
  recordedAt: Date;
  base24kPerGram: string;
  buyMarginPct: number;
  sellMarginPct: number;
  priceLockSeconds: number;
  perGram: Record<string, { buy: string; sell: string }>; // by karat
  perTola24k: { buy: string; sell: string };
}

@Injectable()
export class GoldRateService {
  constructor(private readonly prisma: PrismaService, private readonly settings: SettingsService) {}

  /** Base 24K PKR per gram, before margins. */
  async base(): Promise<{ value: Decimal; source: RateQuote['source']; recordedAt: Date }> {
    const override = await this.settings.get('rate.manualOverride');
    if (override !== null && override !== undefined) {
      return { value: new D(override), source: 'OVERRIDE', recordedAt: new Date() };
    }
    const latest = await this.prisma.goldRate.findFirst({ orderBy: { recordedAt: 'desc' } });
    if (!latest) throw new ServiceUnavailableException('The gold rate has not been set yet.');
    return { value: latest.pricePerGram, source: latest.source, recordedAt: latest.recordedAt };
  }

  async quote(): Promise<RateQuote> {
    const [{ value, source, recordedAt }, s] = await Promise.all([
      this.base(),
      this.settings.getMany(['rate.buyMarginPct', 'rate.sellMarginPct', 'rate.priceLockSeconds']),
    ]);
    const buy24 = value.mul(new D(1).add(new D(s['rate.buyMarginPct']).div(100)));
    const sell24 = value.mul(new D(1).sub(new D(s['rate.sellMarginPct']).div(100)));

    const perGram: RateQuote['perGram'] = {};
    for (const k of KARATS) {
      const f = new D(k).div(24);
      perGram[`${k}K`] = { buy: round2(buy24.mul(f)).toFixed(2), sell: round2(sell24.mul(f)).toFixed(2) };
    }

    return {
      source,
      recordedAt,
      base24kPerGram: round2(value).toFixed(2),
      buyMarginPct: s['rate.buyMarginPct'],
      sellMarginPct: s['rate.sellMarginPct'],
      priceLockSeconds: s['rate.priceLockSeconds'],
      perGram,
      perTola24k: {
        buy: round2(buy24.mul(GRAMS_PER_TOLA)).toFixed(2),
        sell: round2(sell24.mul(GRAMS_PER_TOLA)).toFixed(2),
      },
    };
  }

  /** Selling price of one piece: gold value at the company's buy rate + making charges. */
  priceOf(
    product: Pick<Product, 'weightGrams' | 'karat' | 'makingCharge' | 'makingChargeType'>,
    buy24kPerGram: Decimal,
  ): Decimal {
    const gold = product.weightGrams.mul(buy24kPerGram).mul(new D(product.karat).div(24));
    const making =
      product.makingChargeType === 'PER_GRAM' ? product.makingCharge.mul(product.weightGrams) : product.makingCharge;
    return round2(gold.add(making));
  }

  async buyRate24k(): Promise<Decimal> {
    const [{ value }, margin] = await Promise.all([this.base(), this.settings.get('rate.buyMarginPct')]);
    return value.mul(new D(1).add(new D(margin).div(100)));
  }

  async recordManual(pricePerGram: number, adminId: string) {
    const row = await this.prisma.goldRate.create({
      data: { source: 'MANUAL', pricePerGram: new D(pricePerGram), recordedBy: adminId },
    });
    await this.prisma.auditLog.create({
      data: { actorId: adminId, action: 'SET_GOLD_RATE', entity: 'GoldRate', entityId: row.id, data: { pricePerGram } },
    });
    return row;
  }

  history(days: number) {
    return this.prisma.goldRate.findMany({
      where: { recordedAt: { gte: new Date(Date.now() - days * 86400000) } },
      orderBy: { recordedAt: 'asc' },
      select: { pricePerGram: true, recordedAt: true, source: true },
    });
  }
}
