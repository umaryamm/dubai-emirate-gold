import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth/auth.module";
import { CommonModule } from "./common/common.module";
import { IpThrottlerGuard } from "./common/throttler.guard";
import { GoldRateModule } from "./gold-rate/gold-rate.module";
import { OrdersModule } from "./orders/orders.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProductsModule } from "./products/products.module";
import { SalePointsModule } from "./sale-points/sale-points.module";
import { UsersModule } from "./users/users.module";
import { VerificationModule } from "./verification/verification.module";
import { WorkersModule } from "./workers/workers.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Default limit for every endpoint: 300 requests per minute per visitor.
    // Sensitive endpoints set stricter limits with @Throttle.
    ThrottlerModule.forRoot([{ name: "default", ttl: 60_000, limit: 300 }]),
    PrismaModule,
    CommonModule,
    AuthModule,
    UsersModule,
    GoldRateModule,
    ProductsModule,
    VerificationModule,
    OrdersModule,
    SalePointsModule,
    WorkersModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: IpThrottlerGuard }],
})
export class AppModule {}
