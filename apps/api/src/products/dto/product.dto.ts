import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const CATEGORIES = ['BAR', 'COIN', 'JEWELLERY'] as const;

export class ListProductsQuery {
  @IsOptional() @IsIn(CATEGORIES) category?: (typeof CATEGORIES)[number];
}

export class CreateProductDto {
  @IsString() @MinLength(2) @MaxLength(120) name: string;
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug: lowercase letters, numbers and dashes only' }) slug: string;
  @IsIn(CATEGORIES) category: (typeof CATEGORIES)[number];
  @IsOptional() @IsString() description?: string;
  @IsNumber() @Min(0.001) weightGrams: number;
  @IsString() purity: string;
  @IsInt() @IsIn([24, 22, 21, 18]) karat: number;
  @IsOptional() @IsString() dimensions?: string;
  @IsOptional() @IsString() manufacturer?: string;
  @IsOptional() @IsIn(['FIXED', 'PER_GRAM']) makingChargeType?: 'FIXED' | 'PER_GRAM';
  @IsOptional() @IsNumber() @Min(0) makingCharge?: number;
  @IsOptional() @IsArray() @IsString({ each: true }) images?: string[];
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class UpdateProductDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() dimensions?: string;
  @IsOptional() @IsString() manufacturer?: string;
  @IsOptional() @IsIn(['FIXED', 'PER_GRAM']) makingChargeType?: 'FIXED' | 'PER_GRAM';
  @IsOptional() @IsNumber() @Min(0) makingCharge?: number;
  @IsOptional() @IsArray() @IsString({ each: true }) images?: string[];
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class CreateItemsDto {
  @Type(() => Number) @IsInt() @Min(1) @Max(500) count: number;
  @IsOptional() @IsString() salePointId?: string;
}

export class SetFeatureLockDto {
  /** "section:investor", "category:COIN" or "product:<id>" */
  @Matches(/^(section:[a-z-]+|category:(BAR|COIN|JEWELLERY)|product:[a-z0-9]+)$/)
  key: string;
  @IsBoolean() locked: boolean;
  @IsOptional() @IsString() @MaxLength(60) message?: string;
}
