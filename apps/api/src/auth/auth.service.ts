import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Prisma, Role } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto, RegisterDto } from "./dto/auth.dto";
import { OtpService } from "./otp.service";

const MAX_DIRECT_TEAM = 5;
const MIN_AGE_YEARS = 18;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly otp: OtpService,
  ) {}

  async register(dto: RegisterDto) {
    this.checkAge(dto.dateOfBirth);

    const existing = await this.prisma.user.findUnique({
      where: { mobile: dto.mobile },
    });
    if (existing)
      throw new ConflictException(
        "An account with this mobile number already exists. Log in instead.",
      );
    if (dto.email) {
      const emailTaken = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });
      if (emailTaken)
        throw new ConflictException(
          "This email is already used by another account.",
        );
    }

    // Referral code: only an ACTIVE worker's code works
    let referrer: {
      id: string;
      status: string;
      _count: { teamMembers: number };
    } | null = null;
    if (dto.referralCode) {
      referrer = await this.prisma.workerProfile.findUnique({
        where: { referralCode: dto.referralCode },
        select: {
          id: true,
          status: true,
          _count: { select: { teamMembers: true } },
        },
      });
      if (!referrer || referrer.status !== "ACTIVE") {
        throw new BadRequestException("This referral code is not valid.");
      }
    }

    // Check everything that can fail BEFORE using up the OTP, so people don't need a new code
    if (dto.accountType === "WORKER") {
      if (referrer && referrer._count.teamMembers >= MAX_DIRECT_TEAM) {
        throw new BadRequestException(
          "This worker already has 5 workers in their team. Ask for another referral code.",
        );
      }
      const city = await this.prisma.city.findFirst({
        where: {
          name: { equals: dto.city.trim(), mode: "insensitive" },
          province: { equals: dto.province.trim(), mode: "insensitive" },
        },
      });
      if (!city || !city.registrationOpen) {
        throw new BadRequestException(
          "Worker registration is not open in your city yet.",
        );
      }
    }

    await this.otp.verify(dto.mobile, "REGISTER", dto.otp);

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const role: Role = dto.accountType;

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          role,
          fullName: dto.fullName.trim(),
          dateOfBirth: new Date(dto.dateOfBirth),
          mobile: dto.mobile,
          mobileVerifiedAt: new Date(),
          email: dto.email?.toLowerCase(),
          passwordHash,
          province: dto.province.trim(),
          city: dto.city.trim(),
          area: dto.area.trim(),
          address: dto.address.trim(),
          referredById: referrer?.id,
        },
      });

      if (role === "INVESTOR") {
        await tx.investorWallet.create({ data: { userId: created.id } });
      }

      if (role === "WORKER") {
        await this.createWorkerProfile(tx, created.id, dto, referrer);
      }

      await tx.auditLog.create({
        data: {
          actorId: created.id,
          action: "REGISTER",
          entity: "User",
          entityId: created.id,
          data: { role },
        },
      });
      return created;
    });

    return this.issueToken(user.id, user.role);
  }

  private async createWorkerProfile(
    tx: Prisma.TransactionClient,
    userId: string,
    dto: RegisterDto,
    referrer: { id: string; _count: { teamMembers: number } } | null,
  ) {
    const city = await tx.city.findFirst({
      where: {
        name: { equals: dto.city.trim(), mode: "insensitive" },
        province: { equals: dto.province.trim(), mode: "insensitive" },
      },
    });
    if (!city || !city.registrationOpen) {
      throw new BadRequestException(
        "Worker registration is not open in your city yet.",
      );
    }

    const workersInCity = await tx.workerProfile.count({
      where: { cityId: city.id, onWaitingList: false },
    });
    const cityFull = workersInCity >= city.maxWorkers;
    if (cityFull && !city.waitingListMode) {
      throw new BadRequestException(
        "Worker places in your city are full right now.",
      );
    }

    if (referrer && referrer._count.teamMembers >= MAX_DIRECT_TEAM) {
      throw new BadRequestException(
        "This worker already has 5 workers in their team. Ask for another referral code.",
      );
    }

    const profile = await tx.workerProfile.create({
      data: {
        userId,
        referralCode: await this.uniqueReferralCode(tx),
        cityId: city.id,
        experience: dto.experience,
        headId: referrer?.id,
        onWaitingList: cityFull,
      },
    });
    await tx.earningsWallet.create({ data: { workerId: profile.id } });
  }

  private async uniqueReferralCode(tx: Prisma.TransactionClient) {
    for (let i = 0; i < 10; i++) {
      const code = `DEG-W-${randomInt(100000, 1000000)}`;
      const taken = await tx.workerProfile.findUnique({
        where: { referralCode: code },
      });
      if (!taken) return code;
    }
    throw new Error("Could not generate a referral code");
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { mobile: dto.mobile },
    });
    const ok = user && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!user || !ok)
      throw new UnauthorizedException(
        "Mobile number or password is not correct.",
      );
    if (user.status !== "ACTIVE")
      throw new UnauthorizedException(
        "This account is blocked. Contact support.",
      );
    return this.issueToken(user.id, user.role);
  }

  private checkAge(dob: string) {
    const birth = new Date(dob);
    const limit = new Date();
    limit.setFullYear(limit.getFullYear() - MIN_AGE_YEARS);
    if (Number.isNaN(birth.getTime()) || birth > limit) {
      throw new BadRequestException(
        `You must be at least ${MIN_AGE_YEARS} years old to open an account.`,
      );
    }
  }

  private async issueToken(userId: string, role: Role) {
    const accessToken = await this.jwt.signAsync({ sub: userId, role });
    return { accessToken, role };
  }
}
