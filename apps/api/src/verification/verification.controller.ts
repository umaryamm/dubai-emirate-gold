import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  Param,
  Req,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { clientIp } from "../common/client-ip";
import { VerificationService } from "./verification.service";

@Controller("verify")
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  // 30 checks per minute per visitor: enough for real use, too slow to guess serials
  @Get(":code")
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  verify(
    @Param("code") code: string,
    @Req() req: Request,
    @Headers("user-agent") userAgent?: string,
  ) {
    if (!code || code.length < 6 || code.length > 120) {
      throw new BadRequestException(
        "Enter the serial or certificate number from your product.",
      );
    }
    return this.verification.verify(code, { ip: clientIp(req), userAgent });
  }
}
