import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser, JwtAuthGuard } from '../common/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(2) province?: string;
  @IsOptional() @IsString() @MinLength(2) city?: string;
  @IsOptional() @IsString() @MinLength(2) area?: string;
  @IsOptional() @IsString() @MinLength(5) address?: string;
  @IsOptional() @IsString() @MaxLength(500) experience?: string;
}

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        role: true,
        fullName: true,
        dateOfBirth: true,
        mobile: true,
        email: true,
        province: true,
        city: true,
        area: true,
        address: true,
        kycStatus: true,
        createdAt: true,
        workerProfile: {
          select: {
            referralCode: true,
            status: true,
            rank: true,
            experience: true,
            onWaitingList: true,
            activatedAt: true,
            activationTxId: true,
            _count: { select: { teamMembers: true } },
          },
        },
        investorWallet: { select: { cashBalance: true, goldGrams: true } },
      },
    });
  }

  @Patch('me')
  async update(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    const { experience, ...rest } = dto;
    await this.prisma.user.update({ where: { id: user.id }, data: rest });
    if (experience !== undefined && user.role === 'WORKER') {
      await this.prisma.workerProfile.update({ where: { userId: user.id }, data: { experience } });
    }
    return this.me(user);
  }
}
