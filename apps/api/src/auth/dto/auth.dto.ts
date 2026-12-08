import { Transform } from "class-transformer";
import {
  Equals,
  IsDateString,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

/** Accepts 03XXXXXXXXX, +923XXXXXXXXX or 923XXXXXXXXX and stores 03XXXXXXXXX */
export const normalizeMobile = (v: unknown) => {
  if (typeof v !== "string") return v;
  const digits = v.replace(/[^\d]/g, "");
  if (digits.startsWith("92") && digits.length === 12)
    return "0" + digits.slice(2);
  return digits;
};

const PK_MOBILE = /^03\d{9}$/;
const PK_MOBILE_MSG = "Enter a Pakistani mobile number like 03XX XXXXXXX";

export class SendOtpDto {
  @Transform(({ value }) => normalizeMobile(value))
  @Matches(PK_MOBILE, { message: PK_MOBILE_MSG })
  mobile: string;

  @IsIn(["REGISTER", "RESET_PASSWORD"])
  purpose: "REGISTER" | "RESET_PASSWORD";
}

export class RegisterDto {
  @IsIn(["CUSTOMER", "INVESTOR", "WORKER"])
  accountType: "CUSTOMER" | "INVESTOR" | "WORKER";

  @IsString()
  @MinLength(3)
  @MaxLength(80)
  fullName: string;

  @IsDateString({}, { message: "Enter your date of birth" })
  dateOfBirth: string;

  @Transform(({ value }) => normalizeMobile(value))
  @Matches(PK_MOBILE, { message: PK_MOBILE_MSG })
  mobile: string;

  @Length(6, 6, { message: "The code has 6 digits" })
  otp: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toUpperCase() : value,
  )
  @IsString()
  referralCode?: string;

  @IsString() @MinLength(2) province: string;
  @IsString() @MinLength(2) city: string;
  @IsString() @MinLength(2) area: string;
  @IsString() @MinLength(5) address: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  experience?: string;

  @IsString()
  @MinLength(8, { message: "Use at least 8 characters for your password" })
  password: string;

  @Equals(true, { message: "Accept the terms and conditions to continue" })
  acceptTerms: boolean;
}

export class LoginDto {
  @Transform(({ value }) => normalizeMobile(value))
  @Matches(PK_MOBILE, { message: PK_MOBILE_MSG })
  mobile: string;

  @IsString()
  password: string;
}
