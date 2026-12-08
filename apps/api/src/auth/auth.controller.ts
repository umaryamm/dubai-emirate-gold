import { Body, Controller, Get, HttpCode, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";
import { LoginDto, RegisterDto, SendOtpDto } from "./dto/auth.dto";
import { OtpService } from "./otp.service";

@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly otp: OtpService,
    private readonly prisma: PrismaService,
  ) {}

  // 3 codes per 10 minutes per visitor, on top of the 1-minute wait per number
  @Post("auth/otp")
  @HttpCode(200)
  @Throttle({ default: { limit: 3, ttl: 600_000 } })
  sendOtp(@Body() dto: SendOtpDto) {
    return this.otp.send(dto.mobile, dto.purpose);
  }

  @Post("auth/register")
  @Throttle({ default: { limit: 10, ttl: 600_000 } })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  // 10 login tries per 10 minutes per visitor
  @Post("auth/login")
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 600_000 } })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  /** Cities where worker registration is open (for the sign-up form). */
  @Get("cities")
  cities() {
    return this.prisma.city.findMany({
      where: { registrationOpen: true },
      select: { id: true, name: true, province: true },
      orderBy: [{ province: "asc" }, { name: "asc" }],
    });
  }
}
