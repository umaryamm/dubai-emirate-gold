-- CreateEnum
CREATE TYPE "CoinRequestStatus" AS ENUM ('REQUESTED', 'DISPATCHED', 'COLLECTED', 'REJECTED');

-- AlterEnum
ALTER TYPE "CommissionKind" ADD VALUE 'TEAM_BONUS';

-- AlterEnum
ALTER TYPE "DeliveryMethod" ADD VALUE 'COMPANY_CUSTODY';

-- AlterTable
ALTER TABLE "City" ADD COLUMN     "lockedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "jobFileCharge" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ProductItem" ADD COLUMN     "inCompanyCustody" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "WorkerProfile" ADD COLUMN     "jobConfirmedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "CoinRequest" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "CoinRequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "deliveryMethod" "DeliveryMethod" NOT NULL,
    "address" TEXT,
    "city" TEXT,
    "salePointId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "handledAt" TIMESTAMP(3),
    "handledBy" TEXT,

    CONSTRAINT "CoinRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CoinRequest_status_createdAt_idx" ON "CoinRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "CoinRequest" ADD CONSTRAINT "CoinRequest_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "ProductItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoinRequest" ADD CONSTRAINT "CoinRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
