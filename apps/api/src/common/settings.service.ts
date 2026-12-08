import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

/** Every business number the admin can change, with safe defaults. */
export const SETTING_DEFAULTS = {
  "rate.buyMarginPct": 1.5, // added to the base rate when the company sells
  "rate.sellMarginPct": 1.5, // taken off the base rate when the company buys back
  "rate.manualOverride": null as number | null, // PKR per gram 24K; when set, ignores the feed
  "rate.priceLockSeconds": 900, // 15 minutes to pay by JazzCash/Easypaisa/bank and enter the transaction ID
  "charges.deliveryDefault": 0, // PKR
  "charges.deliveryByCity": {} as Record<string, number>,
  "charges.serviceChargePct": 0,
  "charges.taxPct": 0,
  "commission.ownSalePct": 1,
  "commission.teamSalePct": 0.2,
  "commission.holdingDays": 14,
  "commission.minPayout": 1000,
  "worker.minActivationPurchase": 0, // PKR, set by admin
  "investor.minGrams": 0.1,
  "order.reservationMinutes": 30, // stock is held this long for an unpaid order
  "order.maxQuantity": 5,
  // Worker joining: one coin (set the product slug) + job file charges, paid at sign-up
  "worker.joiningProductSlug": "" as string,
  "worker.jobFileCharge": 1500,
  // Commission is held until the worker's city is locked, or this many days at most
  "commission.lockUntilCityLock": true as boolean,
  "commission.maxLockDays": 60,
  // Extra % on a worker's own sales once their team of 5 is complete (0 = off)
  "commission.teamBonusPct": 0,
  // Payouts open once the worker has sold this much themselves (through their referral code).
  // unlockBy: 'PIECES' = number of products, 'GRAMS' = grams of gold. 0 = no condition.
  "commission.unlockBy": "PIECES" as "PIECES" | "GRAMS",
  "commission.unlockSoldPieces": 10,
  "commission.unlockSoldGrams": 1,
};

export type SettingKey = keyof typeof SETTING_DEFAULTS;

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get<K extends SettingKey>(
    key: K,
  ): Promise<(typeof SETTING_DEFAULTS)[K]> {
    const row = await this.prisma.setting.findUnique({ where: { key } });
    return (
      row ? (row.value as unknown) : SETTING_DEFAULTS[key]
    ) as (typeof SETTING_DEFAULTS)[K];
  }

  async getMany<K extends SettingKey>(
    keys: K[],
  ): Promise<{ [P in K]: (typeof SETTING_DEFAULTS)[P] }> {
    const rows = await this.prisma.setting.findMany({
      where: { key: { in: keys } },
    });
    const out = {} as { [P in K]: (typeof SETTING_DEFAULTS)[P] };
    for (const k of keys) {
      const row = rows.find((r) => r.key === k);
      (out as Record<string, unknown>)[k] = row
        ? row.value
        : SETTING_DEFAULTS[k];
    }
    return out;
  }

  async set(key: SettingKey, value: unknown) {
    const json = (
      value === null ? Prisma.JsonNull : value
    ) as Prisma.InputJsonValue;
    return this.prisma.setting.upsert({
      where: { key },
      create: { key, value: json },
      update: { value: json },
    });
  }
}
