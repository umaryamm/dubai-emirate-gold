import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { randomInt } from "crypto";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";

export type OtpPurpose =
  | "REGISTER"
  | "LOGIN"
  | "RESET_PASSWORD"
  | "TRANSFER"
  | "WITHDRAW";

const OTP_TTL_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

/** Replace with a real Pakistani SMS gateway when the client picks one. */
export interface SmsSender {
  send(mobile: string, message: string): Promise<void>;
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger("OTP");

  constructor(private readonly prisma: PrismaService) {}

  private sms: SmsSender = {
    send: async (mobile, message) => {
      // Development: print the code instead of sending an SMS
      this.logger.warn(`[DEV SMS to ${mobile}] ${message}`);
    },
  };

  async send(mobile: string, purpose: OtpPurpose) {
    const recent = await this.prisma.otpCode.findFirst({
      where: {
        mobile,
        purpose,
        createdAt: {
          gt: new Date(Date.now() - RESEND_COOLDOWN_SECONDS * 1000),
        },
      },
    });
    if (recent)
      throw new BadRequestException(
        "Wait a minute before asking for another code.",
      );

    const code = randomInt(100000, 1000000).toString();
    await this.prisma.otpCode.create({
      data: {
        mobile,
        purpose,
        codeHash: await bcrypt.hash(code, 10),
        expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000),
      },
    });
    await this.sms.send(
      mobile,
      `Your Dubai Emirate Gold code is ${code}. It expires in ${OTP_TTL_MINUTES} minutes.`,
    );
    return { sent: true, expiresInSeconds: OTP_TTL_MINUTES * 60 };
  }

  /** Throws if the code is wrong, expired or used. Marks it used on success. */
  async verify(mobile: string, purpose: OtpPurpose, code: string) {
    const otp = await this.prisma.otpCode.findFirst({
      where: {
        mobile,
        purpose,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });
    if (!otp)
      throw new BadRequestException("The code has expired. Ask for a new one.");
    if (otp.attempts >= MAX_ATTEMPTS)
      throw new BadRequestException(
        "Too many wrong tries. Ask for a new code.",
      );

    const ok = await bcrypt.compare(code, otp.codeHash);
    if (!ok) {
      await this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException("That code is not correct.");
    }
    await this.prisma.otpCode.update({
      where: { id: otp.id },
      data: { consumedAt: new Date() },
    });
  }
}
