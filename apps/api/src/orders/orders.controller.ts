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
import { CurrentUser } from "../common/current-user.decorator";
import { AuthUser, JwtAuthGuard } from "../common/jwt-auth.guard";
import { Roles, RolesGuard } from "../common/roles.guard";
import { SettingsService } from "../common/settings.service";
import {
  ChargesDto,
  CreateOrderDto,
  ListQuery,
  RejectPaymentDto,
  SubmitPaymentDto,
} from "./orders.dto";
import { OrdersService } from "./orders.service";

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly settings: SettingsService,
  ) {}

  // ───── Customer ─────

  @Post("orders")
  @Throttle({ default: { limit: 20, ttl: 600_000 } })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.id, dto);
  }

  @Get("orders")
  mine(@CurrentUser() user: AuthUser) {
    return this.orders.mine(user.id);
  }

  @Get("orders/:number")
  one(@CurrentUser() user: AuthUser, @Param("number") number: string) {
    return this.orders.byNumber(user.id, number);
  }

  @Post("orders/:number/payment")
  @Throttle({ default: { limit: 10, ttl: 600_000 } })
  pay(
    @CurrentUser() user: AuthUser,
    @Param("number") number: string,
    @Body() dto: SubmitPaymentDto,
  ) {
    return this.orders.submitPayment(user.id, number, dto);
  }

  @Post("orders/:number/pay-with-earnings")
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 600_000 } })
  payWithEarnings(
    @CurrentUser() user: AuthUser,
    @Param("number") number: string,
  ) {
    return this.orders.payWithEarnings(user.id, number);
  }

  @Post("orders/:number/cancel")
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param("number") number: string) {
    return this.orders.cancel(user.id, number);
  }

  // ───── Worker joining ─────

  @Get("worker/joining")
  @Roles("WORKER")
  joining(@CurrentUser() user: AuthUser) {
    return this.orders.joiningQuote(user.id);
  }

  @Post("worker/joining")
  @HttpCode(200)
  @Roles("WORKER")
  @Throttle({ default: { limit: 10, ttl: 600_000 } })
  join(@CurrentUser() user: AuthUser) {
    return this.orders.createJoinOrder(user.id);
  }

  // ───── Admin ─────

  @Get("admin/payments")
  @Roles("ADMIN")
  payments(@Query() q: ListQuery) {
    return this.orders.listPayments(q.status);
  }

  @Post("admin/payments/:id/confirm")
  @HttpCode(200)
  @Roles("ADMIN")
  confirm(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.orders.confirmPayment(id, user.id);
  }

  @Post("admin/payments/:id/reject")
  @HttpCode(200)
  @Roles("ADMIN")
  reject(
    @Param("id") id: string,
    @Body() dto: RejectPaymentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orders.rejectPayment(id, user.id, dto.reason);
  }

  @Get("admin/settings/charges")
  @Roles("ADMIN")
  charges() {
    return this.settings.getMany([
      "charges.deliveryDefault",
      "charges.deliveryByCity",
      "charges.serviceChargePct",
      "charges.taxPct",
      "worker.minActivationPurchase",
      "order.reservationMinutes",
    ]);
  }

  @Put("admin/settings/charges")
  @Roles("ADMIN")
  async setCharges(@Body() dto: ChargesDto) {
    if (dto.deliveryDefault !== undefined)
      await this.settings.set("charges.deliveryDefault", dto.deliveryDefault);
    if (dto.deliveryByCity !== undefined)
      await this.settings.set("charges.deliveryByCity", dto.deliveryByCity);
    if (dto.serviceChargePct !== undefined)
      await this.settings.set("charges.serviceChargePct", dto.serviceChargePct);
    if (dto.taxPct !== undefined)
      await this.settings.set("charges.taxPct", dto.taxPct);
    if (dto.minActivationPurchase !== undefined)
      await this.settings.set(
        "worker.minActivationPurchase",
        dto.minActivationPurchase,
      );
    if (dto.reservationMinutes !== undefined)
      await this.settings.set(
        "order.reservationMinutes",
        dto.reservationMinutes,
      );
    return this.charges();
  }
}
