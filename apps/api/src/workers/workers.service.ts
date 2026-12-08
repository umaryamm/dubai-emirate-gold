import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PayoutStatus, Prisma } from "@prisma/client";
import { SettingsService } from "../common/settings.service";
import { PrismaService } from "../prisma/prisma.service";
import { CommissionService } from "./commission.service";

const D = Prisma.Decimal;

@Injectable()
export class WorkersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly commissions: CommissionService,
  ) {}

  private async profileOf(userId: string) {
    const wp = await this.prisma.workerProfile.findUnique({
      where: { userId },
    });
    if (!wp) throw new ForbiddenException("This is only for workers.");
    return wp;
  }

  async dashboard(userId: string) {
    const wp = await this.profileOf(userId);
    await this.commissions.releaseMatured(wp.id);

    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const notReversed = { status: { not: "REVERSED" as const } };

    const sumSales = (from?: Date) =>
      this.prisma.commission.aggregate({
        where: {
          workerId: wp.id,
          kind: "OWN_SALE",
          ...notReversed,
          ...(from ? { createdAt: { gte: from } } : {}),
        },
        _sum: { baseAmount: true },
      });
    const sumEarned = (kind: "OWN_SALE" | "TEAM_SALE") =>
      this.prisma.commission.aggregate({
        where: { workerId: wp.id, kind, ...notReversed },
        _sum: { amount: true },
      });

    const [
      wallet,
      today,
      month,
      total,
      ownEarned,
      teamEarned,
      members,
      levels,
      minPayout,
    ] = await Promise.all([
      this.prisma.earningsWallet.upsert({
        where: { workerId: wp.id },
        create: { workerId: wp.id },
        update: {},
      }),
      sumSales(startOfDay),
      sumSales(startOfMonth),
      sumSales(),
      sumEarned("OWN_SALE"),
      sumEarned("TEAM_SALE"),
      this.prisma.workerProfile.findMany({
        where: { headId: wp.id },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          status: true,
          rank: true,
          createdAt: true,
          city: { select: { name: true } },
          user: { select: { fullName: true } },
        },
      }),
      // How many workers at each level below this one (names are not shown beyond the 5 direct workers)
      this.prisma.$queryRaw<{ lvl: number; count: number }[]>`
        WITH RECURSIVE tree AS (
          SELECT id, 1 AS lvl FROM "WorkerProfile" WHERE "headId" = ${wp.id}
          UNION ALL
          SELECT w.id, t.lvl + 1 FROM "WorkerProfile" w JOIN tree t ON w."headId" = t.id WHERE t.lvl < 12
        )
        SELECT lvl, COUNT(*)::int AS count FROM tree GROUP BY lvl ORDER BY lvl`,
      this.settings.get("commission.minPayout"),
    ]);
    const payout = await this.commissions.payoutStatus(this.prisma, wp.id);

    // Each direct worker's own sales and total earnings
    const ids = members.map((m) => m.id);
    const [memberSales, memberEarnings] = ids.length
      ? await Promise.all([
          this.prisma.commission.groupBy({
            by: ["workerId"],
            where: { workerId: { in: ids }, kind: "OWN_SALE", ...notReversed },
            _sum: { baseAmount: true },
          }),
          this.prisma.commission.groupBy({
            by: ["workerId"],
            where: { workerId: { in: ids }, ...notReversed },
            _sum: { amount: true },
          }),
        ])
      : [[], []];

    const activeDirect = members.filter((m) => m.status === "ACTIVE").length;

    const [city, coins] = await Promise.all([
      this.prisma.city.findUniqueOrThrow({
        where: { id: wp.cityId },
        select: { name: true, lockedAt: true },
      }),
      this.prisma.productItem.findMany({
        where: {
          currentOwnerId: userId,
          ownership: { some: { ownerId: userId } },
          OR: [
            { inCompanyCustody: true },
            { coinRequests: { some: { userId } } },
          ],
        },
        select: {
          id: true,
          serialNumber: true,
          inCompanyCustody: true,
          product: { select: { name: true } },
          coinRequests: {
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { status: true, createdAt: true, deliveryMethod: true },
          },
        },
      }),
    ]);

    return {
      referralCode: wp.referralCode,
      status: wp.status,
      rank: wp.rank,
      activatedAt: wp.activatedAt,
      onWaitingList: wp.onWaitingList,
      jobConfirmedAt: wp.jobConfirmedAt,
      city,
      payout,
      coins: coins.map((c) => ({
        id: c.id,
        name: c.product.name,
        serialNumber: c.serialNumber,
        inCompanyCustody: c.inCompanyCustody,
        request: c.coinRequests[0] ?? null,
      })),
      wallet: {
        pending: wallet.pending,
        available: wallet.available,
        paidOut: wallet.paidOut,
      },
      minPayout,
      sales: {
        today: today._sum.baseAmount ?? new D(0),
        month: month._sum.baseAmount ?? new D(0),
        total: total._sum.baseAmount ?? new D(0),
      },
      earnings: {
        own: ownEarned._sum.amount ?? new D(0),
        team: teamEarned._sum.amount ?? new D(0),
      },
      team: {
        size: members.length,
        active: activeDirect,
        members: members.map((m) => ({
          name: m.user.fullName,
          city: m.city.name,
          rank: m.rank,
          status: m.status,
          joinedAt: m.createdAt,
          sales:
            memberSales.find((x) => x.workerId === m.id)?._sum.baseAmount ??
            new D(0),
          earnings:
            memberEarnings.find((x) => x.workerId === m.id)?._sum.amount ??
            new D(0),
        })),
        levels: levels.map((l) => ({
          level: Number(l.lvl),
          count: Number(l.count),
        })),
      },
    };
  }

  async commissionsOf(userId: string) {
    const wp = await this.profileOf(userId);
    return this.prisma.commission.findMany({
      where: { workerId: wp.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        kind: true,
        ratePct: true,
        baseAmount: true,
        amount: true,
        status: true,
        availableAt: true,
        createdAt: true,
        order: { select: { number: true } },
      },
    });
  }

  async payoutsOf(userId: string) {
    const wp = await this.profileOf(userId);
    return this.prisma.payout.findMany({
      where: { workerId: wp.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        amount: true,
        method: true,
        accountInfo: true,
        status: true,
        reference: true,
        createdAt: true,
        paidAt: true,
      },
    });
  }

  async requestPayout(
    userId: string,
    amount: number,
    method: string,
    accountInfo: string,
  ) {
    const wp = await this.profileOf(userId);
    if (wp.status !== "ACTIVE")
      throw new BadRequestException(
        "Your worker account must be active to request a payout.",
      );
    await this.commissions.releaseMatured(wp.id);

    const ps = await this.commissions.payoutStatus(this.prisma, wp.id);
    if (!ps.unlocked) {
      throw new BadRequestException(
        ps.unlockBy === "GRAMS"
          ? `Payouts unlock after you have sold ${ps.target} g of gold. You have sold ${Number(ps.sold.toFixed(3))} g so far.`
          : `Payouts unlock after you have sold ${ps.target} products. You have sold ${ps.sold} so far.`,
      );
    }
    const min = await this.settings.get("commission.minPayout");
    if (amount < min)
      throw new BadRequestException(
        `The minimum payout is Rs ${min.toLocaleString("en-PK")}.`,
      );
    const open = await this.prisma.payout.count({
      where: { workerId: wp.id, status: { in: ["REQUESTED", "APPROVED"] } },
    });
    if (open > 0)
      throw new BadRequestException(
        "You already have a payout being processed.",
      );

    const amt = new D(amount).toDecimalPlaces(2);
    return this.prisma.$transaction(async (tx) => {
      // Take the money from the wallet only if it is really there (stops double spending)
      const taken = await tx.earningsWallet.updateMany({
        where: { workerId: wp.id, available: { gte: amt } },
        data: { available: { decrement: amt } },
      });
      if (taken.count !== 1)
        throw new BadRequestException("You do not have that much available.");
      const wallet = await tx.earningsWallet.findUniqueOrThrow({
        where: { workerId: wp.id },
      });
      await tx.ledgerEntry.create({
        data: {
          userId,
          account: "EARNINGS",
          type: "PAYOUT",
          amount: amt.neg(),
          balanceAfter: wallet.available,
          refType: "Payout",
        },
      });
      return tx.payout.create({
        data: {
          workerId: wp.id,
          amount: amt,
          method,
          accountInfo: accountInfo.trim(),
        },
        select: { id: true, amount: true, status: true, createdAt: true },
      });
    });
  }

  // ───── Admin ─────

  listPayouts(status: PayoutStatus = "REQUESTED") {
    return this.prisma.payout.findMany({
      where: { status },
      orderBy: {
        createdAt:
          status === "REQUESTED" || status === "APPROVED" ? "asc" : "desc",
      },
      take: 100,
      select: {
        id: true,
        amount: true,
        method: true,
        accountInfo: true,
        status: true,
        reference: true,
        createdAt: true,
        paidAt: true,
        worker: {
          select: {
            referralCode: true,
            user: { select: { fullName: true, mobile: true } },
          },
        },
      },
    });
  }

  async approvePayout(id: string, adminId: string) {
    const r = await this.prisma.payout.updateMany({
      where: { id, status: "REQUESTED" },
      data: { status: "APPROVED", reviewedBy: adminId },
    });
    if (r.count !== 1)
      throw new BadRequestException("This payout is not waiting for approval.");
    await this.audit(adminId, "APPROVE_PAYOUT", id);
    return { approved: true };
  }

  async markPaid(id: string, adminId: string, reference: string) {
    return this.prisma.$transaction(async (tx) => {
      const p = await tx.payout.findUnique({ where: { id } });
      if (!p) throw new NotFoundException("Payout not found");
      if (p.status !== "APPROVED")
        throw new BadRequestException(
          "Approve the payout before marking it paid.",
        );
      await tx.payout.update({
        where: { id },
        data: { status: "PAID", reference, paidAt: new Date() },
      });
      await tx.earningsWallet.update({
        where: { workerId: p.workerId },
        data: { paidOut: { increment: p.amount } },
      });
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: "PAY_PAYOUT",
          entity: "Payout",
          entityId: id,
          data: { reference },
        },
      });
      return { paid: true };
    });
  }

  /** Rejecting puts the money back into the worker's available balance. */
  async rejectPayout(id: string, adminId: string) {
    return this.prisma.$transaction(async (tx) => {
      const p = await tx.payout.findUnique({
        where: { id },
        include: { worker: { select: { userId: true } } },
      });
      if (!p) throw new NotFoundException("Payout not found");
      if (p.status !== "REQUESTED" && p.status !== "APPROVED")
        throw new BadRequestException("This payout can no longer be rejected.");
      await tx.payout.update({
        where: { id },
        data: { status: "REJECTED", reviewedBy: adminId },
      });
      const wallet = await tx.earningsWallet.update({
        where: { workerId: p.workerId },
        data: { available: { increment: p.amount } },
      });
      await tx.ledgerEntry.create({
        data: {
          userId: p.worker.userId,
          account: "EARNINGS",
          type: "ADJUSTMENT",
          amount: p.amount,
          balanceAfter: wallet.available,
          refType: "Payout",
          refId: id,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: "REJECT_PAYOUT",
          entity: "Payout",
          entityId: id,
        },
      });
      return { rejected: true };
    });
  }

  // ───── Joining coin kept by the company ─────

  async requestCoin(
    userId: string,
    itemId: string,
    dto: {
      deliveryMethod: "DELIVERY" | "PICKUP";
      address?: string;
      city?: string;
      salePointId?: string;
    },
  ) {
    const item = await this.prisma.productItem.findFirst({
      where: { id: itemId, currentOwnerId: userId, inCompanyCustody: true },
    });
    if (!item) throw new NotFoundException("Coin not found.");
    const open = await this.prisma.coinRequest.findFirst({
      where: { itemId, status: "REQUESTED" },
    });
    if (open)
      throw new BadRequestException(
        "You have already requested this coin. We will contact you.",
      );
    if (dto.deliveryMethod === "DELIVERY" && (!dto.address || !dto.city))
      throw new BadRequestException("Enter your delivery address and city.");
    if (dto.deliveryMethod === "PICKUP") {
      const sp = await this.prisma.salePoint.findFirst({
        where: { id: dto.salePointId, isActive: true },
      });
      if (!sp)
        throw new BadRequestException("Choose a sale point to collect from.");
    }
    return this.prisma.coinRequest.create({
      data: {
        itemId,
        userId,
        deliveryMethod: dto.deliveryMethod,
        address: dto.deliveryMethod === "DELIVERY" ? dto.address?.trim() : null,
        city: dto.deliveryMethod === "DELIVERY" ? dto.city?.trim() : null,
        salePointId: dto.deliveryMethod === "PICKUP" ? dto.salePointId : null,
      },
      select: { id: true, status: true, createdAt: true },
    });
  }

  listCoinRequests(
    status: "REQUESTED" | "DISPATCHED" | "COLLECTED" | "REJECTED" = "REQUESTED",
  ) {
    return this.prisma.coinRequest.findMany({
      where: { status },
      orderBy: { createdAt: status === "REQUESTED" ? "asc" : "desc" },
      take: 100,
      select: {
        id: true,
        status: true,
        deliveryMethod: true,
        address: true,
        city: true,
        salePointId: true,
        createdAt: true,
        handledAt: true,
        item: {
          select: { serialNumber: true, product: { select: { name: true } } },
        },
        user: {
          select: {
            fullName: true,
            mobile: true,
            workerProfile: {
              select: { referralCode: true, rank: true, jobConfirmedAt: true },
            },
          },
        },
      },
    });
  }

  /** DISPATCHED / COLLECTED hands the coin over; REJECTED leaves it in custody. */
  async updateCoinRequest(
    id: string,
    status: "DISPATCHED" | "COLLECTED" | "REJECTED",
    adminId: string,
    note?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const r = await tx.coinRequest.findUnique({ where: { id } });
      if (!r) throw new NotFoundException("Request not found");
      if (r.status !== "REQUESTED")
        throw new BadRequestException("This request has already been handled.");
      await tx.coinRequest.update({
        where: { id },
        data: { status, note, handledAt: new Date(), handledBy: adminId },
      });
      if (status !== "REJECTED")
        await tx.productItem.update({
          where: { id: r.itemId },
          data: { inCompanyCustody: false },
        });
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: `COIN_${status}`,
          entity: "CoinRequest",
          entityId: id,
          data: { note: note ?? null },
        },
      });
      return { id, status };
    });
  }

  /** Admin hands over a kept coin directly (e.g. team complete), without a request from the worker. */
  async releaseCoin(itemId: string, adminId: string) {
    const item = await this.prisma.productItem.findFirst({
      where: { id: itemId, inCompanyCustody: true },
    });
    if (!item)
      throw new NotFoundException("Coin not found in company custody.");
    await this.prisma.productItem.update({
      where: { id: itemId },
      data: { inCompanyCustody: false },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: "RELEASE_COIN",
        entity: "ProductItem",
        entityId: itemId,
      },
    });
    return { released: true };
  }

  // ───── Cities ─────

  async listCities() {
    const cities = await this.prisma.city.findMany({
      orderBy: [{ province: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        province: true,
        maxWorkers: true,
        registrationOpen: true,
        waitingListMode: true,
        lockedAt: true,
      },
    });
    const counts = await this.prisma.workerProfile.groupBy({
      by: ["cityId", "status"],
      _count: { _all: true },
    });
    const confirmed = await this.prisma.workerProfile.groupBy({
      by: ["cityId"],
      where: { jobConfirmedAt: { not: null } },
      _count: { _all: true },
    });
    return cities.map((c) => ({
      ...c,
      workers: counts
        .filter((x) => x.cityId === c.id)
        .reduce((n, x) => n + x._count._all, 0),
      active:
        counts.find((x) => x.cityId === c.id && x.status === "ACTIVE")?._count
          ._all ?? 0,
      jobsConfirmed: confirmed.find((x) => x.cityId === c.id)?._count._all ?? 0,
    }));
  }

  async updateCity(
    id: string,
    data: {
      maxWorkers?: number;
      registrationOpen?: boolean;
      waitingListMode?: boolean;
    },
    adminId: string,
  ) {
    await this.prisma.city.update({ where: { id }, data });
    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: "UPDATE_CITY",
        entity: "City",
        entityId: id,
        data,
      },
    });
    return { updated: true };
  }

  private audit(actorId: string, action: string, entityId: string) {
    return this.prisma.auditLog.create({
      data: { actorId, action, entity: "Payout", entityId },
    });
  }
}
