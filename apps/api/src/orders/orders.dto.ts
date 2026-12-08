import { Transform } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from "class-validator";

export class CreateOrderDto {
  @IsString() productSlug: string;

  @IsInt() @Min(1) @Max(20) quantity: number;

  @IsIn(["DELIVERY", "PICKUP"]) deliveryMethod: "DELIVERY" | "PICKUP";

  @ValidateIf((o) => o.deliveryMethod === "PICKUP")
  @IsString({ message: "Choose a sale point to collect from" })
  salePointId?: string;

  @ValidateIf((o) => o.deliveryMethod === "DELIVERY")
  @IsString()
  @MinLength(5, { message: "Enter your complete delivery address" })
  @MaxLength(300)
  address?: string;

  @ValidateIf((o) => o.deliveryMethod === "DELIVERY")
  @IsString()
  @MinLength(2, { message: "Enter your city" })
  city?: string;
}

/** Methods a customer can pay with by entering a transaction ID. */
export const MANUAL_METHODS = [
  "JAZZCASH",
  "EASYPAISA",
  "BANK_TRANSFER",
] as const;

export class SubmitPaymentDto {
  @IsIn(MANUAL_METHODS) method: (typeof MANUAL_METHODS)[number];

  @IsString()
  @MinLength(4, { message: "Enter the account or mobile number you paid from" })
  @MaxLength(40)
  accountNumber: string;

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Matches(/^[A-Z0-9-]{6,40}$/, {
    message: "Enter the transaction ID exactly as it appears on your receipt",
  })
  transactionId: string;
}

export class RejectPaymentDto {
  @IsOptional() @IsString() @MaxLength(200) reason?: string;
}

export class ListQuery {
  @IsOptional() @IsIn(["PENDING", "CONFIRMED", "FAILED"]) status?:
    | "PENDING"
    | "CONFIRMED"
    | "FAILED";
}

export class ChargesDto {
  @IsOptional() @IsNumber() @Min(0) deliveryDefault?: number;
  /** { "Lahore": 500, "Karachi": 700 } */
  @IsOptional() @IsObject() deliveryByCity?: Record<string, number>;
  @IsOptional() @IsNumber() @Min(0) @Max(50) serviceChargePct?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(50) taxPct?: number;
  @IsOptional() @IsNumber() @Min(0) minActivationPurchase?: number;
  @IsOptional() @IsInt() @Min(5) @Max(240) reservationMinutes?: number;
}
