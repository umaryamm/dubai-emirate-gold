import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Product, ProductCategory } from '@prisma/client';
import { randomBytes, randomInt } from 'crypto';
import { GoldRateService } from '../gold-rate/gold-rate.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateItemsDto, CreateProductDto, SetFeatureLockDto, UpdateProductDto } from './dto/product.dto';

const CATEGORY_PREFIX: Record<ProductCategory, string> = { BAR: 'B', COIN: 'C', JEWELLERY: 'J' };

export interface LockInfo {
  locked: boolean;
  message: string | null;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService, private readonly rates: GoldRateService) {}

  // ───── Public ─────

  async list(category?: ProductCategory) {
    const products = await this.prisma.product.findMany({
      where: { isActive: true, ...(category ? { category } : {}) },
      orderBy: [{ category: 'asc' }, { weightGrams: 'asc' }],
      include: { _count: { select: { items: { where: { status: 'IN_STOCK' } } } } },
    });
    const [buy24, locks] = await Promise.all([this.rates.buyRate24k().catch(() => null), this.lockMap()]);
    return products.map((p) => this.present(p, p._count.items, buy24, locks));
  }

  async bySlug(slug: string) {
    const p = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      include: { _count: { select: { items: { where: { status: 'IN_STOCK' } } } } },
    });
    if (!p) throw new NotFoundException('Product not found');
    const [buy24, locks] = await Promise.all([this.rates.buyRate24k().catch(() => null), this.lockMap()]);
    return this.present(p, p._count.items, buy24, locks);
  }

  async publicLocks() {
    return this.prisma.featureLock.findMany({ where: { locked: true }, select: { key: true, message: true } });
  }

  private present(p: Product, inStock: number, buy24: Prisma.Decimal | null, locks: Map<string, string>) {
    const lockMsg = locks.get(`product:${p.id}`) ?? locks.get(`category:${p.category}`) ?? null;
    const outOfStock = inStock === 0;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      description: p.description,
      weightGrams: p.weightGrams.toFixed(3),
      purity: p.purity,
      karat: p.karat,
      dimensions: p.dimensions,
      manufacturer: p.manufacturer,
      images: p.images,
      price: buy24 ? this.rates.priceOf(p, buy24).toFixed(2) : null,
      inStock,
      lock: {
        locked: !!lockMsg || outOfStock,
        message: lockMsg ?? (outOfStock ? 'Out of Stock' : null),
      } as LockInfo,
    };
  }

  private async lockMap() {
    const rows = await this.prisma.featureLock.findMany({ where: { locked: true } });
    return new Map(rows.map((r) => [r.key, r.message]));
  }

  // ───── Admin ─────

  async create(dto: CreateProductDto) {
    const exists = await this.prisma.product.findUnique({ where: { slug: dto.slug } });
    if (exists) throw new ConflictException('A product with this slug already exists');
    return this.prisma.product.create({
      data: {
        ...dto,
        weightGrams: new Prisma.Decimal(dto.weightGrams),
        makingCharge: new Prisma.Decimal(dto.makingCharge ?? 0),
      },
    });
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.mustExist(id);
    const { makingCharge, ...rest } = dto;
    return this.prisma.product.update({
      where: { id },
      data: { ...rest, ...(makingCharge !== undefined ? { makingCharge: new Prisma.Decimal(makingCharge) } : {}) },
    });
  }

  /** Creates individual pieces, each with its own serial, certificate number and QR token. */
  async createItems(productId: string, dto: CreateItemsDto) {
    const product = await this.mustExist(productId);
    const created = [];
    for (let i = 0; i < dto.count; i++) {
      created.push(
        await this.prisma.productItem.create({
          data: {
            productId,
            salePointId: dto.salePointId,
            serialNumber: await this.uniqueSerial(product),
            certificateNumber: `CERT-${Date.now().toString(36).toUpperCase()}-${randomInt(1000, 10000)}`,
            qrToken: randomBytes(16).toString('hex'),
          },
          select: { id: true, serialNumber: true, certificateNumber: true, qrToken: true },
        }),
      );
    }
    return created;
  }

  async setLock(dto: SetFeatureLockDto) {
    return this.prisma.featureLock.upsert({
      where: { key: dto.key },
      create: { key: dto.key, locked: dto.locked, message: dto.message ?? 'Coming Soon' },
      update: { locked: dto.locked, ...(dto.message ? { message: dto.message } : {}) },
    });
  }

  allLocks() {
    return this.prisma.featureLock.findMany({ orderBy: { key: 'asc' } });
  }

  private async uniqueSerial(product: Product) {
    for (let i = 0; i < 10; i++) {
      const serial = `DEG-${CATEGORY_PREFIX[product.category]}${product.karat}-${randomInt(100000, 1000000)}`;
      const taken = await this.prisma.productItem.findUnique({ where: { serialNumber: serial } });
      if (!taken) return serial;
    }
    throw new Error('Could not generate a serial number');
  }

  private async mustExist(id: string) {
    const p = await this.prisma.product.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Product not found');
    return p;
  }
}
