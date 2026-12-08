import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from "class-validator";
import { CurrentUser } from "../common/current-user.decorator";
import { AuthUser, JwtAuthGuard } from "../common/jwt-auth.guard";
import { Roles, RolesGuard } from "../common/roles.guard";
import { SettingsService } from "../common/settings.service";
import { CommissionService } from "./commission.service";
import { WorkersService } from "./workers.service";

class PayoutRequestDto {
  @IsNumber() @Min(1) amount: number;
  @IsIn(["JAZZCASH", "EASYPAISA", "BANK_TRANSFER"]) method: string;
  /** Account number / IBAN and account title */
  @IsString() @MinLength(6) @MaxLength(120) accountInfo: string;
}

class PayoutQuery {
  @IsOptional() @IsIn(["REQUESTED", "APPROVED", "PAID", "REJECTED"]) status?:
    | "REQUESTED"
    | "APPROVED"
    | "PAID"
    | "REJECTED";
}

class MarkPaidDto {
  @IsString() @MinLength(3) @MaxLength(80) reference: string;
}

class CoinRequestDto {
  @IsIn(["DELIVERY", "PICKUP"]) deliveryMethod: "DELIVERY" | "PICKUP";
  @ValidateIf((o) => o.deliveryMethod === "DELIVERY")
  @IsString()
  @MinLength(5)
  address?: string;
  @ValidateIf((o) => o.deliveryMethod === "DELIVERY")
  @IsString()
  @MinLength(2)
  city?: string;
  @ValidateIf((o) => o.deliveryMethod === "PICKUP")
  @IsString()
  salePointId?: string;
}

class CoinRequestQuery {
  @IsOptional()
  @IsIn(["REQUESTED", "DISPATCHED", "COLLECTED", "REJECTED"])
  status?: "REQUESTED" | "DISPATCHED" | "COLLECTED" | "REJECTED";
}

class CoinRequestUpdateDto {
  @IsIn(["DISPATCHED", "COLLECTED", "REJECTED"]) status:
    | "DISPATCHED"
    | "COLLECTED"
    | "REJECTED";
  @IsOptional() @IsString() @MaxLength(200) note?: string;
}

class CityUpdateDto {
  @IsOptional() @IsInt() @Min(0) maxWorkers?: number;
  @IsOptional() @IsBoolean() registrationOpen?: boolean;
  @IsOptional() @IsBoolean() waitingListMode?: boolean;
}

class WorkerSettingsDto {
  @IsOptional() @IsString() joiningProductSlug?: string;
  @IsOptional() @IsNumber() @Min(0) jobFileCharge?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(20) ownSalePct?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(20) teamSalePct?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(20) teamBonusPct?: number;
  @IsOptional() @IsInt() @Min(0) @Max(365) holdingDays?: number;
  @IsOptional() @IsBoolean() lockUntilCityLock?: boolean;
  @IsOptional() @IsInt() @Min(1) @Max(365) maxLockDays?: number;
  @IsOptional() @IsNumber() @Min(0) minPayout?: number;
  /** Payouts open after the worker has sold this many products (PIECES) or grams (GRAMS) */
  @IsOptional() @IsIn(["PIECES", "GRAMS"]) unlockBy?: "PIECES" | "GRAMS";
  @IsOptional() @IsInt() @Min(0) @Max(10000) unlockSoldPieces?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(1000) unlockSoldGrams?: number;
}

const WORKER_SETTING_KEYS = {
  joiningProductSlug: "worker.joiningProductSlug",
  jobFileCharge: "worker.jobFileCharge",
  ownSalePct: "commission.ownSalePct",
  teamSalePct: "commission.teamSalePct",
  teamBonusPct: "commission.teamBonusPct",
  holdingDays: "commission.holdingDays",
  lockUntilCityLock: "commission.lockUntilCityLock",
  maxLockDays: "commission.maxLockDays",
  minPayout: "commission.minPayout",
  unlockBy: "commission.unlockBy",
  unlockSoldPieces: "commission.unlockSoldPieces",
  unlockSoldGrams: "commission.unlockSoldGrams",
} as const;

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class WorkersController {
  constructor(
    private readonly workers: WorkersService,
    private readonly commissionService: CommissionService,
    private readonly settings: SettingsService,
  ) {}

  // ───── Worker ─────

  @Get("worker/dashboard")
  @Roles("WORKER")
  dashboard(@CurrentUser() user: AuthUser) {
    return this.workers.dashboard(user.id);
  }

  @Get("worker/commissions")
  @Roles("WORKER")
  commissions(@CurrentUser() user: AuthUser) {
    return this.workers.commissionsOf(user.id);
  }

  @Get("worker/payouts")
  @Roles("WORKER")
  payouts(@CurrentUser() user: AuthUser) {
    return this.workers.payoutsOf(user.id);
  }

  @Post("worker/payouts")
  @Roles("WORKER")
  @Throttle({ default: { limit: 5, ttl: 600_000 } })
  requestPayout(@CurrentUser() user: AuthUser, @Body() dto: PayoutRequestDto) {
    return this.workers.requestPayout(
      user.id,
      dto.amount,
      dto.method,
      dto.accountInfo,
    );
  }

  // ───── Admin ─────

  @Get("admin/payouts")
  @Roles("ADMIN")
  list(@Query() q: PayoutQuery) {
    return this.workers.listPayouts(q.status);
  }

  @Post("admin/payouts/:id/approve")
  @HttpCode(200)
  @Roles("ADMIN")
  approve(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.workers.approvePayout(id, user.id);
  }

  @Post("admin/payouts/:id/paid")
  @HttpCode(200)
  @Roles("ADMIN")
  paid(
    @Param("id") id: string,
    @Body() dto: MarkPaidDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.workers.markPaid(id, user.id, dto.reference);
  }

  @Post("admin/payouts/:id/reject")
  @HttpCode(200)
  @Roles("ADMIN")
  reject(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.workers.rejectPayout(id, user.id);
  }

  // ───── Joining coin ─────

  @Post("worker/coins/:itemId/request")
  @Roles("WORKER")
  @Throttle({ default: { limit: 5, ttl: 600_000 } })
  requestCoin(
    @CurrentUser() user: AuthUser,
    @Param("itemId") itemId: string,
    @Body() dto: CoinRequestDto,
  ) {
    return this.workers.requestCoin(user.id, itemId, dto);
  }

  @Get("admin/coin-requests")
  @Roles("ADMIN")
  coinRequests(@Query() q: CoinRequestQuery) {
    return this.workers.listCoinRequests(q.status);
  }

  @Post("admin/coin-requests/:id")
  @HttpCode(200)
  @Roles("ADMIN")
  updateCoinRequest(
    @Param("id") id: string,
    @Body() dto: CoinRequestUpdateDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.workers.updateCoinRequest(id, dto.status, user.id, dto.note);
  }

  @Post("admin/coins/:itemId/release")
  @HttpCode(200)
  @Roles("ADMIN")
  releaseCoin(@Param("itemId") itemId: string, @CurrentUser() user: AuthUser) {
    return this.workers.releaseCoin(itemId, user.id);
  }

  // ───── Cities ─────

  @Get("admin/cities")
  @Roles("ADMIN")
  cities() {
    return this.workers.listCities();
  }

  @Post("admin/cities/:id")
  @HttpCode(200)
  @Roles("ADMIN")
  updateCity(
    @Param("id") id: string,
    @Body() dto: CityUpdateDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.workers.updateCity(id, dto, user.id);
  }

  @Post("admin/cities/:id/lock")
  @HttpCode(200)
  @Roles("ADMIN")
  async lockCity(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.commissionService.lockCity(id, user.id);
    return { locked: true };
  }

  @Post("admin/cities/:id/unlock")
  @HttpCode(200)
  @Roles("ADMIN")
  async unlockCity(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.commissionService.unlockCity(id, user.id);
    return { unlocked: true };
  }

  // ───── Worker settings ─────

  @Get("admin/settings/workers")
  @Roles("ADMIN")
  workerSettings() {
    return this.settings.getMany(Object.values(WORKER_SETTING_KEYS));
  }

  @Put("admin/settings/workers")
  @Roles("ADMIN")
  async setWorkerSettings(@Body() dto: WorkerSettingsDto) {
    for (const [field, key] of Object.entries(WORKER_SETTING_KEYS) as [
      keyof WorkerSettingsDto,
      (typeof WORKER_SETTING_KEYS)[keyof typeof WORKER_SETTING_KEYS],
    ][]) {
      if (dto[field] !== undefined) await this.settings.set(key, dto[field]);
    }
    return this.workerSettings();
  }
}
