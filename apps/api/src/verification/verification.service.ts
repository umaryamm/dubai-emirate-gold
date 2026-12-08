import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/** "Muhammad Ali Khan" → "M**** A**** K****" */
export const maskName = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + '****' : ''))
    .join(' ');

const COUNTRY_NAMES: Record<string, string> = { PK: 'Pakistan', AE: 'United Arab Emirates' };

@Injectable()
export class VerificationService {
  constructor(private readonly prisma: PrismaService) {}

  async verify(rawCode: string, meta: { ip?: string; userAgent?: string }) {
    const code = rawCode.trim();
    const item = await this.prisma.productItem.findFirst({
      where: {
        OR: [{ serialNumber: code.toUpperCase() }, { certificateNumber: code.toUpperCase() }, { qrToken: code.toLowerCase() }],
      },
      include: {
        product: true,
        currentOwner: { select: { fullName: true, country: true } },
        ownership: { where: { toAt: null }, orderBy: { fromAt: 'desc' }, take: 1 },
      },
    });

    const result = !item ? 'NOT_FOUND' : item.status === 'LOST_STOLEN' ? 'LOST_STOLEN' : 'VERIFIED';

    await this.prisma.scanLog.create({
      data: { code: code.slice(0, 120), itemId: item?.id, result, ip: meta.ip, userAgent: meta.userAgent?.slice(0, 300) },
    });

    if (!item) {
      return { result, message: 'This number is not in our records. The product may not be genuine.' };
    }

    const p = item.product;
    return {
      result,
      message:
        result === 'LOST_STOLEN'
          ? 'This product has been reported lost or stolen. Do not buy it, and contact us.'
          : 'This product is registered with Dubai Emirate Gold.',
      product: {
        name: p.name,
        category: p.category,
        weightGrams: p.weightGrams.toFixed(3),
        purity: p.purity,
        karat: p.karat,
        image: p.images[0] ?? null,
      },
      serialNumber: item.serialNumber,
      certificateNumber: item.certificateNumber,
      firstSoldAt: item.firstSoldAt,
      owner: item.currentOwner
        ? {
            name: maskName(item.currentOwner.fullName),
            country: COUNTRY_NAMES[item.currentOwner.country] ?? item.currentOwner.country,
            since: item.ownership[0]?.fromAt ?? null,
          }
        : null,
      inCompanyStock: item.status === 'IN_STOCK',
    };
  }
}
