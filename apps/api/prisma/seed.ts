/* Development seed: admin account, starter cities, starter products and terms placeholders.
   Real limits, products and rates are set by the admin later. */
import { Prisma, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const mobile = process.env.SEED_ADMIN_MOBILE ?? '03000000000';
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';

  await prisma.user.upsert({
    where: { mobile },
    update: {},
    create: {
      role: 'ADMIN',
      fullName: 'Platform Admin',
      dateOfBirth: new Date('1990-01-01'),
      mobile,
      mobileVerifiedAt: new Date(),
      passwordHash: await bcrypt.hash(password, 12),
      province: 'Punjab',
      city: 'Lahore',
      area: '-',
      address: '-',
    },
  });

  const cities: [string, string][] = [
    ['Lahore', 'Punjab'],
    ['Faisalabad', 'Punjab'],
    ['Rawalpindi', 'Punjab'],
    ['Multan', 'Punjab'],
    ['Karachi', 'Sindh'],
    ['Hyderabad', 'Sindh'],
    ['Islamabad', 'Islamabad Capital Territory'],
    ['Peshawar', 'Khyber Pakhtunkhwa'],
    ['Quetta', 'Balochistan'],
  ];
  for (const [name, province] of cities) {
    await prisma.city.upsert({
      where: { name_province: { name, province } },
      update: {},
      // Development defaults; the admin sets the real limits
      create: { name, province, maxWorkers: 50, registrationOpen: true },
    });
  }

  const products: Prisma.ProductCreateInput[] = [
    { slug: 'gold-bar-1g', name: 'Gold Bar 1 g', category: 'BAR', weightGrams: new Prisma.Decimal(1), purity: '999.9', karat: 24 },
    { slug: 'gold-bar-10g', name: 'Gold Bar 10 g', category: 'BAR', weightGrams: new Prisma.Decimal(10), purity: '999.9', karat: 24 },
    { slug: 'gold-bar-1-tola', name: 'Gold Bar 1 tola', category: 'BAR', weightGrams: new Prisma.Decimal('11.664'), purity: '999.9', karat: 24 },
    { slug: 'gold-coin-24k-8g', name: 'Gold Coin 24K 8 g', category: 'COIN', weightGrams: new Prisma.Decimal(8), purity: '999.9', karat: 24 },
  ];
  for (const p of products) {
    await prisma.product.upsert({ where: { slug: p.slug }, update: {}, create: p });
  }

  for (const audience of ['CUSTOMER', 'WORKER'] as const) {
    for (const kind of ['TERMS', 'POLICY']) {
      await prisma.termsDocument.upsert({
        where: { audience_kind_version: { audience, kind, version: 1 } },
        update: {},
        create: { audience, kind, version: 1, content: `[${audience} ${kind} — text to be provided by the client]` },
      });
    }
  }

  // Optional: a starting rate for local testing only
  if (process.env.SEED_GOLD_RATE) {
    await prisma.goldRate.create({ data: { source: 'MANUAL', pricePerGram: new Prisma.Decimal(process.env.SEED_GOLD_RATE) } });
  }

  console.log(`Seed done. Admin login: ${mobile} / ${password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
