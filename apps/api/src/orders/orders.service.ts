import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { OrderStatus, Prisma } from "@prisma/client";
import { randomInt } from "crypto";
import { SettingsService } from "../common/settings.service";
import { GoldRateService } from "../gold-rate/gold-rate.service";
import { PrismaService } from "../prisma/prisma.service";
import { CommissionService } from "../workers/commission.service";
import { CreateOrderDto, SubmitPaymentDto } from "./orders.dto";

const D = Prisma.Decimal;
const round2 = (d: Prisma.Decimal) => d.toDecimalPlaces(2, D.ROUND_HALF_UP);

const ORDER_SELECT = {
  id: true,
  number: true,
  type: true,
  status: true,
  deliveryMethod: true,
  address: true,
  city: true,
  subtotal: true,
  deliveryCharge: true,
  serviceCharge: true,
  tax: true,
  jobFileCharge: true,
  total: true,
  goldRateUsed: true,
  priceLockedUntil: true,
  createdAt: true,
  salePoint: { select: { name: true, address: true } },
  items: {
    select: {
      unitPrice: true,
      product: {
        select: {
          name: true,
          slug: true,
          category: true,
          weightGrams: true,
          karat: true,
        },
      },
      item: { select: { serialNumber: true } },
    },
  },
  payments: {
    select: {
      id: true,
      method: true,
      transactionId: true,
      amount: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" as const },
  },
} satisfies Prisma.OrderSelect;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rates: GoldRateService,
    private readonly settings: SettingsService,
    private readonly commissions: CommissionService,
  ) {}

  // ───────────── Customer ─────────────

  async create(userId: string, dto: CreateOrderDto) {
    await this.releaseExpired();

    const s = await this.settings.getMany([
      "order.maxQuantity",
      "rate.priceLockSeconds",
      "charges.deliveryDefault",
      "charges.deliveryByCity",
      "charges.serviceChargePct",
      "charges.taxPct",
      "worker.minActivationPurchase",
      "worker.joiningProductSlug",
    ]);
    if (dto.quantity > s["order.maxQuantity"]) {
      throw new BadRequestException(
        `You can order up to ${s["order.maxQuantity"]} pieces at a time.`,
      );
    }

    const product = await this.prisma.product.findFirst({
      where: { slug: dto.productSlug, isActive: true },
    });
    if (!product) throw new NotFoundException("Product not found");

    const lock = await this.prisma.featureLock.findFirst({
      where: {
        locked: true,
        key: { in: [`product:${product.id}`, `category:${product.category}`] },
      },
    });
    if (lock) throw new BadRequestException(lock.message);

    if (dto.deliveryMethod === "PICKUP") {
      const sp = await this.prisma.salePoint.findFirst({
        where: { id: dto.salePointId, isActive: true },
      });
      if (!sp)
        throw new BadRequestException("Choose a sale point to collect from.");
    }

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        role: true,
        referredById: true,
        workerProfile: { select: { status: true } },
      },
    });

    // Price is always worked out here on the server, never taken from the browser
    const buy24 = await this.rates.buyRate24k();
    const unitPrice = this.rates.priceOf(product, buy24);
    const subtotal = round2(unitPrice.mul(dto.quantity));

    const byCity = s["charges.deliveryByCity"] as Record<string, number>;
    const cityKey = Object.keys(byCity).find(
      (c) => c.toLowerCase() === (dto.city ?? "").trim().toLowerCase(),
    );
    const deliveryCharge =
      dto.deliveryMethod === "PICKUP"
        ? new D(0)
        : new D(cityKey ? byCity[cityKey] : s["charges.deliveryDefault"]);
    const serviceCharge = round2(
      subtotal.mul(s["charges.serviceChargePct"]).div(100),
    );
    const tax = round2(subtotal.mul(s["charges.taxPct"]).div(100));
    const total = round2(
      subtotal.add(deliveryCharge).add(serviceCharge).add(tax),
    );

    // Workers activate through the joining order when a joining coin is set up
    const isActivation =
      !s["worker.joiningProductSlug"] &&
      user.role === "WORKER" &&
      user.workerProfile?.status === "INACTIVE" &&
      subtotal.gte(new D(s["worker.minActivationPurchase"]));

    return this.prisma.$transaction(async (tx) => {
      // Lock the pieces so two buyers can never get the same one
      const pieces = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "ProductItem"
        WHERE "productId" = ${product.id} AND status = 'IN_STOCK'
        ORDER BY "createdAt" ASC
        LIMIT ${dto.quantity}
        FOR UPDATE SKIP LOCKED`;
      if (pieces.length < dto.quantity) {
        throw new ConflictException(
          pieces.length === 0
            ? "This product is out of stock."
            : `Only ${pieces.length} left in stock.`,
        );
      }
      await tx.productItem.updateMany({
        where: { id: { in: pieces.map((p) => p.id) } },
        data: { status: "RESERVED" },
      });

      return tx.order.create({
        data: {
          number: this.orderNumber(),
          userId,
          type: isActivation ? "WORKER_ACTIVATION" : "PURCHASE",
          deliveryMethod: dto.deliveryMethod,
          salePointId: dto.deliveryMethod === "PICKUP" ? dto.salePointId : null,
          address:
            dto.deliveryMethod === "DELIVERY" ? dto.address?.trim() : null,
          city: dto.deliveryMethod === "DELIVERY" ? dto.city?.trim() : null,
          subtotal,
          deliveryCharge,
          serviceCharge,
          tax,
          total,
          goldRateUsed: round2(buy24),
          priceLockedUntil: new Date(
            Date.now() + s["rate.priceLockSeconds"] * 1000,
          ),
          soldByWorkerId: user.referredById,
          items: {
            create: pieces.map((p) => ({
              productId: product.id,
              itemId: p.id,
              unitPrice,
            })),
          },
        },
        select: ORDER_SELECT,
      });
    });
  }

  async submitPayment(userId: string, number: string, dto: SubmitPaymentDto) {
    const order = await this.ownOrder(userId, number);
    if (order.status !== "PENDING_PAYMENT")
      throw new BadRequestException("This order is not waiting for payment.");
    if (order.priceLockedUntil < new Date()) {
      await this.cancel(userId, number);
      throw new BadRequestException(
        "The price lock has expired. Start the order again to get today’s price.",
      );
    }
    if (order.payments.some((p) => p.status === "PENDING")) {
      throw new ConflictException(
        "We already have a payment for this order. We are checking it.",
      );
    }

    const used = await this.prisma.payment.findFirst({
      where: {
        method: dto.method,
        transactionId: dto.transactionId,
        status: { not: "FAILED" },
      },
    });
    if (used)
      throw new ConflictException("This transaction ID has already been used.");

    try {
      await this.prisma.payment.create({
        data: {
          orderId: order.id,
          method: dto.method,
          accountNumber: dto.accountNumber.trim(),
          transactionId: dto.transactionId,
          amount: order.total,
        },
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2002"
      ) {
        throw new ConflictException(
          "This transaction ID has already been used.",
        );
      }
      throw e;
    }
    return this.byNumber(userId, number);
  }

  async cancel(userId: string, number: string) {
    const order = await this.ownOrder(userId, number);
    if (
      order.status !== "PENDING_PAYMENT" ||
      order.payments.some((p) => p.status === "PENDING")
    ) {
      throw new BadRequestException(
        "This order can no longer be cancelled here. Contact support.",
      );
    }
    await this.releaseOrder(order.id, "CANCELLED");
    return { cancelled: true };
  }

  mine(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: ORDER_SELECT,
    });
  }

  async byNumber(userId: string, number: string) {
    const order = await this.prisma.order.findFirst({
      where: { number, userId },
      select: ORDER_SELECT,
    });
    if (!order) throw new NotFoundException("Order not found");
    return order;
  }

  // ───────────── Worker joining ─────────────

  /** What a new worker pays to join: one coin (kept by the company) + job file charges. */
  async joiningQuote(userId: string) {
    const [slug, fee] = await Promise.all([
      this.settings.get("worker.joiningProductSlug"),
      this.settings.get("worker.jobFileCharge"),
    ]);
    if (!slug) return null;
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
    });
    if (!product) return null;
    const price = this.rates.priceOf(product, await this.rates.buyRate24k());
    const pending = await this.prisma.order.findFirst({
      where: {
        userId,
        type: "WORKER_ACTIVATION",
        status: "PENDING_PAYMENT",
        priceLockedUntil: { gt: new Date() },
      },
      select: { number: true, payments: { select: { status: true } } },
      orderBy: { createdAt: "desc" },
    });
    return {
      product: {
        name: product.name,
        slug: product.slug,
        weightGrams: product.weightGrams,
        karat: product.karat,
      },
      coinPrice: price,
      jobFileCharge: round2(new D(fee)),
      total: round2(price.add(fee)),
      pendingOrder: pending
        ? {
            number: pending.number,
            paymentSubmitted: pending.payments.some(
              (p) => p.status === "PENDING",
            ),
          }
        : null,
    };
  }

  async createJoinOrder(userId: string) {
    const wp = await this.prisma.workerProfile.findUnique({
      where: { userId },
      select: { status: true, onWaitingList: true },
    });
    if (!wp) throw new BadRequestException("Only workers can do this.");
    if (wp.status !== "INACTIVE")
      throw new BadRequestException("Your worker account is already active.");
    if (wp.onWaitingList)
      throw new BadRequestException(
        "Your city is full right now. We will let you know when a place opens.",
      );

    await this.releaseExpired();
    const quote = await this.joiningQuote(userId);
    if (!quote)
      throw new BadRequestException(
        "Worker joining is not set up yet. Please try again later.",
      );
    if (quote.pendingOrder)
      return this.byNumber(userId, quote.pendingOrder.number);

    const s = await this.settings.getMany(["rate.priceLockSeconds"]);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { referredById: true },
    });
    const product = await this.prisma.product.findFirstOrThrow({
      where: { slug: quote.product.slug },
    });
    const buy24 = await this.rates.buyRate24k();

    return this.prisma.$transaction(async (tx) => {
      const pieces = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "ProductItem"
        WHERE "productId" = ${product.id} AND status = 'IN_STOCK'
        ORDER BY "createdAt" ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED`;
      if (!pieces.length)
        throw new ConflictException(
          "Joining coins are out of stock right now. Please try again later.",
        );
      await tx.productItem.update({
        where: { id: pieces[0].id },
        data: { status: "RESERVED" },
      });

      return tx.order.create({
        data: {
          number: this.orderNumber(),
          userId,
          type: "WORKER_ACTIVATION",
          deliveryMethod: "COMPANY_CUSTODY",
          subtotal: quote.coinPrice,
          jobFileCharge: quote.jobFileCharge,
          total: quote.total,
          goldRateUsed: round2(buy24),
          priceLockedUntil: new Date(
            Date.now() + s["rate.priceLockSeconds"] * 1000,
          ),
          soldByWorkerId: user.referredById,
          items: {
            create: [
              {
                productId: product.id,
                itemId: pieces[0].id,
                unitPrice: quote.coinPrice,
              },
            ],
          },
        },
        select: ORDER_SELECT,
      });
    });
  }

  // ───────────── Admin ─────────────

  listPayments(status: "PENDING" | "CONFIRMED" | "FAILED" = "PENDING") {
    return this.prisma.payment.findMany({
      where: { status },
      orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" },
      take: 100,
      select: {
        id: true,
        method: true,
        accountNumber: true,
        transactionId: true,
        amount: true,
        status: true,
        createdAt: true,
        confirmedAt: true,
        order: {
          select: {
            number: true,
            type: true,
            total: true,
            deliveryMethod: true,
            user: { select: { fullName: true, mobile: true } },
            items: { select: { product: { select: { name: true } } } },
          },
        },
      },
    });
  }

  /** Admin has checked the money arrived: hand ownership to the buyer. */
  async confirmPayment(paymentId: string, adminId: string) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        select: { orderId: true, status: true },
      });
      if (!payment) throw new NotFoundException("Payment not found");
      if (payment.status !== "PENDING")
        throw new BadRequestException("This payment has already been handled.");

      // Mark confirmed only if still pending (stops double confirmation)
      const updated = await tx.payment.updateMany({
        where: { id: paymentId, status: "PENDING" },
        data: {
          status: "CONFIRMED",
          confirmedBy: adminId,
          confirmedAt: new Date(),
        },
      });
      if (updated.count !== 1)
        throw new ConflictException(
          "This payment was just handled by someone else.",
        );

      const number = await this.settle(tx, payment.orderId, paymentId);
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: "CONFIRM_PAYMENT",
          entity: "Payment",
          entityId: paymentId,
          data: { order: number },
        },
      });
      return { confirmed: true, order: number };
    });
  }

  /** A worker pays for an order from their available earnings. */
  async payWithEarnings(userId: string, number: string) {
    const order = await this.ownOrder(userId, number);
    if (order.status !== "PENDING_PAYMENT")
      throw new BadRequestException("This order is not waiting for payment.");
    if (order.payments.some((p) => p.status === "PENDING"))
      throw new ConflictException("We already have a payment for this order.");
    if (order.priceLockedUntil < new Date()) {
      await this.cancel(userId, number);
      throw new BadRequestException(
        "The price lock has expired. Start the order again to get today’s price.",
      );
    }
    const wp = await this.prisma.workerProfile.findUnique({
      where: { userId },
      select: { id: true, status: true },
    });
    if (!wp || wp.status !== "ACTIVE")
      throw new BadRequestException(
        "Only active workers can pay with earnings.",
      );

    await this.prisma.$transaction(async (tx) => {
      const taken = await tx.earningsWallet.updateMany({
        where: { workerId: wp.id, available: { gte: order.total } },
        data: { available: { decrement: order.total } },
      });
      if (taken.count !== 1)
        throw new BadRequestException(
          "You do not have enough available earnings for this order.",
        );
      const wallet = await tx.earningsWallet.findUniqueOrThrow({
        where: { workerId: wp.id },
      });
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          method: "WALLET_EARNINGS",
          amount: order.total,
          status: "CONFIRMED",
          confirmedAt: new Date(),
        },
      });
      await tx.ledgerEntry.create({
        data: {
          userId,
          account: "EARNINGS",
          type: "PURCHASE",
          amount: order.total.neg(),
          balanceAfter: wallet.available,
          refType: "Order",
          refId: order.id,
        },
      });
      await this.settle(tx, order.id, payment.id);
    });
    return this.byNumber(userId, number);
  }

  /**
   * Money received: order paid, pieces sold and registered to the buyer,
   * commission created, worker activated if this was their activation purchase.
   */
  private async settle(
    tx: Prisma.TransactionClient,
    orderId: string,
    paymentId: string,
  ) {
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: {
        items: true,
        user: { select: { workerProfile: { select: { id: true } } } },
      },
    });
    const now = new Date();
    await tx.order.update({ where: { id: orderId }, data: { status: "PAID" } });

    for (const line of order.items) {
      if (!line.itemId) continue;
      await tx.productItem.update({
        where: { id: line.itemId },
        data: {
          status: "SOLD",
          currentOwnerId: order.userId,
          firstSoldAt: now,
          inCompanyCustody: order.deliveryMethod === "COMPANY_CUSTODY",
        },
      });
      await tx.ownershipRecord.create({
        data: {
          itemId: line.itemId,
          ownerId: order.userId,
          source: "PURCHASE",
          fromAt: now,
        },
      });
    }

    // Commission (first sale only) — before activation, so a worker's own activation purchase pays their referrer, not themselves
    await this.commissions.createForOrder(tx, orderId);

    if (order.type === "WORKER_ACTIVATION" && order.user.workerProfile) {
      const pay = await tx.payment.findUniqueOrThrow({
        where: { id: paymentId },
        select: { transactionId: true },
      });
      await tx.workerProfile.update({
        where: { id: order.user.workerProfile.id },
        data: {
          status: "ACTIVE",
          activatedAt: now,
          activationTxId: pay.transactionId ?? order.number,
        },
      });
      // A new active worker can lift their head (and those above) to Head or Super Manager
      await this.commissions.refreshRanks(tx, order.user.workerProfile.id);
    }
    return order.number;
  }

  async rejectPayment(paymentId: string, adminId: string, reason?: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });
    if (!payment) throw new NotFoundException("Payment not found");
    if (payment.status !== "PENDING")
      throw new BadRequestException("This payment has already been handled.");
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: "FAILED", confirmedBy: adminId, confirmedAt: new Date() },
    });
    await this.releaseOrder(payment.orderId, "CANCELLED");
    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: "REJECT_PAYMENT",
        entity: "Payment",
        entityId: paymentId,
        data: { reason: reason ?? null },
      },
    });
    return { rejected: true };
  }

  // ───────────── Helpers ─────────────

  private async ownOrder(userId: string, number: string) {
    const order = await this.prisma.order.findFirst({
      where: { number, userId },
      select: {
        id: true,
        status: true,
        total: true,
        priceLockedUntil: true,
        payments: { select: { status: true } },
      },
    });
    if (!order) throw new NotFoundException("Order not found");
    return order;
  }

  /** Puts reserved pieces back in stock and closes the order. */
  private async releaseOrder(orderId: string, status: OrderStatus) {
    await this.prisma.$transaction(async (tx) => {
      const lines = await tx.orderItem.findMany({
        where: { orderId },
        select: { itemId: true },
      });
      const ids = lines.map((l) => l.itemId).filter((x): x is string => !!x);
      await tx.productItem.updateMany({
        where: { id: { in: ids }, status: "RESERVED" },
        data: { status: "IN_STOCK" },
      });
      await tx.order.update({ where: { id: orderId }, data: { status } });
    });
  }

  /** Unpaid orders with no payment submitted give their stock back after the reservation time. */
  private async releaseExpired() {
    const minutes = await this.settings.get("order.reservationMinutes");
    const stale = await this.prisma.order.findMany({
      where: {
        status: "PENDING_PAYMENT",
        createdAt: { lt: new Date(Date.now() - minutes * 60_000) },
        payments: { none: { status: { in: ["PENDING", "CONFIRMED"] } } },
      },
      select: { id: true },
      take: 50,
    });
    for (const o of stale) await this.releaseOrder(o.id, "CANCELLED");
  }

  private orderNumber() {
    const d = new Date();
    const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    return `DEG-${ymd}-${randomInt(10000, 100000)}`;
  }
}
