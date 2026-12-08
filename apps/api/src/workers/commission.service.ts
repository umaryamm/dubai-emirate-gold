import { Injectable } from "@nestjs/common";
import { Prisma, WorkerRank } from "@prisma/client";
import { SettingsService } from "../common/settings.service";
import { PrismaService } from "../prisma/prisma.service";

const D = Prisma.Decimal;
const round2 = (d: Prisma.Decimal) => d.toDecimalPlaces(2, D.ROUND_HALF_UP);
const TEAM_SIZE = 5;

/**
 * Commission rules
 * - Only on the FIRST sale of a piece from the company (ProductItem.commissionSettled).
 * - The worker whose referral code the buyer joined with gets ownSalePct (default 1%).
 * - That worker's direct head gets teamSalePct (default 0.2%). Nothing goes further up.
 * - Only ACTIVE workers earn.
 * - Commission is PENDING until the worker's city is locked (or maxLockDays at most), then the
 *   normal holdingDays, then AVAILABLE to withdraw or spend.
 * - Optional TEAM_BONUS: extra % on the worker's own sales once their team of 5 is complete.
 */
@Injectable()
export class CommissionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  /** Call inside the transaction that marks an order paid. */
  async createForOrder(tx: Prisma.TransactionClient, orderId: string) {
    const s = await this.settings.getMany([
      "commission.ownSalePct",
      "commission.teamSalePct",
      "commission.holdingDays",
      "commission.lockUntilCityLock",
      "commission.maxLockDays",
      "commission.teamBonusPct",
    ]);
    const workerSelect = {
      id: true,
      status: true,
      city: { select: { lockedAt: true } },
      _count: {
        select: { teamMembers: { where: { status: "ACTIVE" as const } } },
      },
    };
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: {
        id: true,
        soldByWorker: {
          select: { ...workerSelect, head: { select: workerSelect } },
        },
        items: {
          select: {
            unitPrice: true,
            itemId: true,
            item: { select: { commissionSettled: true } },
          },
        },
      },
    });

    // Held until the worker's city is locked (or maxLockDays at most); normal holding period once it is locked
    const availableFor = (w: { city: { lockedAt: Date | null } }) => {
      const days =
        s["commission.lockUntilCityLock"] && !w.city.lockedAt
          ? s["commission.maxLockDays"]
          : s["commission.holdingDays"];
      return new Date(Date.now() + days * 86_400_000);
    };

    const seller =
      order.soldByWorker?.status === "ACTIVE" ? order.soldByWorker : null;
    const head = seller?.head?.status === "ACTIVE" ? seller.head : null;
    const sellerTeamComplete =
      !!seller && seller._count.teamMembers >= TEAM_SIZE;
    const totals = new Map<string, Prisma.Decimal>();
    const add = (id: string, amt: Prisma.Decimal) =>
      totals.set(id, (totals.get(id) ?? new D(0)).add(amt));

    for (const line of order.items) {
      if (!line.itemId || line.item?.commissionSettled) continue; // resale or already paid: no commission

      if (seller) {
        const at = availableFor(seller);
        const amount = round2(
          line.unitPrice.mul(s["commission.ownSalePct"]).div(100),
        );
        await tx.commission.create({
          data: {
            workerId: seller.id,
            orderId,
            itemId: line.itemId,
            kind: "OWN_SALE",
            ratePct: s["commission.ownSalePct"],
            baseAmount: line.unitPrice,
            amount,
            availableAt: at,
          },
        });
        add(seller.id, amount);

        // Bonus on the worker's OWN sale for having a complete team (reward, never a condition)
        if (sellerTeamComplete && s["commission.teamBonusPct"] > 0) {
          const bonus = round2(
            line.unitPrice.mul(s["commission.teamBonusPct"]).div(100),
          );
          await tx.commission.create({
            data: {
              workerId: seller.id,
              orderId,
              itemId: line.itemId,
              kind: "TEAM_BONUS",
              ratePct: s["commission.teamBonusPct"],
              baseAmount: line.unitPrice,
              amount: bonus,
              availableAt: at,
            },
          });
          add(seller.id, bonus);
        }
      }
      if (head) {
        const amount = round2(
          line.unitPrice.mul(s["commission.teamSalePct"]).div(100),
        );
        await tx.commission.create({
          data: {
            workerId: head.id,
            orderId,
            itemId: line.itemId,
            kind: "TEAM_SALE",
            ratePct: s["commission.teamSalePct"],
            baseAmount: line.unitPrice,
            amount,
            availableAt: availableFor(head),
          },
        });
        add(head.id, amount);
      }
      // The piece's first sale is now settled, whether or not a worker earned on it
      await tx.productItem.update({
        where: { id: line.itemId },
        data: { commissionSettled: true },
      });
    }

    for (const [workerId, amount] of totals) {
      await tx.earningsWallet.upsert({
        where: { workerId },
        create: { workerId, pending: amount },
        update: { pending: { increment: amount } },
      });
    }

    // Release held commission early for anyone who now meets an unlock condition
    for (const workerId of totals.keys()) await this.checkUnlock(tx, workerId);
  }

  /** What this worker has sold themselves (first sales through their code): pieces and grams. */
  async soldStats(
    tx: Prisma.TransactionClient,
    workerId: string,
  ): Promise<{ pieces: number; grams: number }> {
    const rows = await tx.$queryRaw<{ pieces: number; grams: string | null }[]>`
      SELECT COUNT(*)::int AS pieces, COALESCE(SUM(p."weightGrams"), 0)::text AS grams
      FROM "Commission" c
      JOIN "ProductItem" i ON i.id = c."itemId"
      JOIN "Product" p ON p.id = i."productId"
      WHERE c."workerId" = ${workerId} AND c.kind = 'OWN_SALE' AND c.status <> 'REVERSED'`;
    return {
      pieces: Number(rows[0]?.pieces ?? 0),
      grams: Number(rows[0]?.grams ?? 0),
    };
  }

  /** Payouts open once the worker has sold the admin's target (pieces or grams). */
  async payoutStatus(tx: Prisma.TransactionClient, workerId: string) {
    const [by, pieces, grams, sold] = await Promise.all([
      this.settings.get("commission.unlockBy"),
      this.settings.get("commission.unlockSoldPieces"),
      this.settings.get("commission.unlockSoldGrams"),
      this.soldStats(tx, workerId),
    ]);
    const target = by === "GRAMS" ? grams : pieces;
    const done = by === "GRAMS" ? sold.grams : sold.pieces;
    return {
      unlockBy: by,
      target,
      sold: done,
      soldPieces: sold.pieces,
      soldGrams: sold.grams,
      unlocked: target <= 0 || done >= target,
    };
  }

  /**
   * Held commission is released (normal holding period only) at the EARLIEST of:
   * team of 5 complete · city locked · maxLockDays (set when the commission was created).
   */
  async checkUnlock(tx: Prisma.TransactionClient, workerId: string) {
    const [w, holdingDays] = await Promise.all([
      tx.workerProfile.findUniqueOrThrow({
        where: { id: workerId },
        select: {
          city: { select: { lockedAt: true } },
          _count: { select: { teamMembers: { where: { status: "ACTIVE" } } } },
        },
      }),
      this.settings.get("commission.holdingDays"),
    ]);
    const unlocked = !!w.city.lockedAt || w._count.teamMembers >= TEAM_SIZE;
    if (!unlocked) return false;
    await tx.$executeRaw`
      UPDATE "Commission"
      SET "availableAt" = GREATEST("createdAt" + make_interval(days => ${holdingDays}::int), now())
      WHERE "workerId" = ${workerId} AND status = 'PENDING'
        AND "availableAt" > GREATEST("createdAt" + make_interval(days => ${holdingDays}::int), now())`;
    return true;
  }

  /**
   * Admin locks a city: registration closes, every worker there with a complete team of 5
   * gets "Job confirmed", and held commission moves to the normal holding period.
   */
  async lockCity(cityId: string, adminId: string) {
    const holdingDays = await this.settings.get("commission.holdingDays");
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.city.update({
        where: { id: cityId },
        data: { lockedAt: now, registrationOpen: false },
      });

      const workers = await tx.workerProfile.findMany({
        where: { cityId, status: "ACTIVE", jobConfirmedAt: null },
        select: {
          id: true,
          _count: { select: { teamMembers: { where: { status: "ACTIVE" } } } },
        },
      });
      const complete = workers
        .filter((w) => w._count.teamMembers >= TEAM_SIZE)
        .map((w) => w.id);
      if (complete.length)
        await tx.workerProfile.updateMany({
          where: { id: { in: complete } },
          data: { jobConfirmedAt: now },
        });

      await tx.$executeRaw`
        UPDATE "Commission" c
        SET "availableAt" = GREATEST(c."createdAt" + make_interval(days => ${holdingDays}::int), now())
        FROM "WorkerProfile" w
        WHERE c."workerId" = w.id AND w."cityId" = ${cityId} AND c.status = 'PENDING'`;

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: "LOCK_CITY",
          entity: "City",
          entityId: cityId,
          data: { jobsConfirmed: complete.length },
        },
      });
    });
    await this.releaseMatured();
  }

  async unlockCity(cityId: string, adminId: string) {
    await this.prisma.city.update({
      where: { id: cityId },
      data: { lockedAt: null, registrationOpen: true },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: "UNLOCK_CITY",
        entity: "City",
        entityId: cityId,
      },
    });
  }

  /** Moves commission past its holding period from pending to available. Safe to call often. */
  async releaseMatured(workerId?: string) {
    const due = await this.prisma.commission.groupBy({
      by: ["workerId"],
      where: {
        status: "PENDING",
        availableAt: { lte: new Date() },
        ...(workerId ? { workerId } : {}),
      },
      _sum: { amount: true },
    });
    for (const row of due) {
      const sum = row._sum.amount ?? new D(0);
      await this.prisma.$transaction(async (tx) => {
        const moved = await tx.commission.updateMany({
          where: {
            workerId: row.workerId,
            status: "PENDING",
            availableAt: { lte: new Date() },
          },
          data: { status: "AVAILABLE" },
        });
        if (moved.count === 0) return;
        const wallet = await tx.earningsWallet.update({
          where: { workerId: row.workerId },
          data: { pending: { decrement: sum }, available: { increment: sum } },
          include: { worker: { select: { userId: true } } },
        });
        await tx.ledgerEntry.create({
          data: {
            userId: wallet.worker.userId,
            account: "EARNINGS",
            type: "COMMISSION",
            amount: sum,
            balanceAfter: wallet.available,
            refType: "Commission",
          },
        });
      });
    }
  }

  /**
   * Rank rules: 5 active workers in your team = HEAD.
   * HEAD whose 5 workers are all HEAD or above = SUPER_MANAGER.
   * Rank is a title only; it never changes commission.
   * Re-checks this worker and everyone above them.
   */
  async refreshRanks(tx: Prisma.TransactionClient, workerId: string) {
    let currentId: string | null = workerId;
    for (let depth = 0; currentId && depth < 50; depth++) {
      const w: {
        id: string;
        rank: WorkerRank;
        headId: string | null;
        jobConfirmedAt: Date | null;
        city: { lockedAt: Date | null };
        teamMembers: { status: string; rank: WorkerRank }[];
      } = await tx.workerProfile.findUniqueOrThrow({
        where: { id: currentId },
        select: {
          id: true,
          rank: true,
          headId: true,
          jobConfirmedAt: true,
          city: { select: { lockedAt: true } },
          teamMembers: { select: { status: true, rank: true } },
        },
      });
      const active = w.teamMembers.filter((m) => m.status === "ACTIVE");
      let rank: WorkerRank = "WORKER";
      if (active.length >= TEAM_SIZE) {
        rank =
          active.filter((m) => m.rank !== "WORKER").length >= TEAM_SIZE
            ? "SUPER_MANAGER"
            : "HEAD";
      }
      if (rank !== w.rank)
        await tx.workerProfile.update({ where: { id: w.id }, data: { rank } });
      if (active.length >= TEAM_SIZE) await this.checkUnlock(tx, w.id);
      // In an already locked city, completing the team confirms the job straight away
      if (active.length >= TEAM_SIZE && w.city.lockedAt && !w.jobConfirmedAt) {
        await tx.workerProfile.update({
          where: { id: w.id },
          data: { jobConfirmedAt: new Date() },
        });
      }
      currentId = w.headId;
    }
  }
}
