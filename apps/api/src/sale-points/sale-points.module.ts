import { Body, Controller, Get, Module, Post, UseGuards } from "@nestjs/common";
import { IsNumber, IsOptional, IsString, MinLength } from "class-validator";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { Roles, RolesGuard } from "../common/roles.guard";
import { PrismaService } from "../prisma/prisma.service";

class CreateSalePointDto {
  @IsString() @MinLength(2) name: string;
  @IsString() cityId: string;
  @IsString() @MinLength(5) address: string;
  @IsOptional() @IsNumber() lat?: number;
  @IsOptional() @IsNumber() lng?: number;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() whatsapp?: string;
  @IsOptional() @IsString() hours?: string;
}

@Controller()
class SalePointsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("sale-points")
  list() {
    return this.prisma.salePoint.findMany({
      where: { isActive: true },
      orderBy: [{ city: { name: "asc" } }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        address: true,
        lat: true,
        lng: true,
        phone: true,
        whatsapp: true,
        hours: true,
        city: { select: { name: true, province: true } },
      },
    });
  }

  @Post("admin/sale-points")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("ADMIN")
  create(@Body() dto: CreateSalePointDto) {
    return this.prisma.salePoint.create({ data: dto });
  }
}

@Module({ controllers: [SalePointsController] })
export class SalePointsModule {}
