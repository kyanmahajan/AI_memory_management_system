import {
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateChunkDto {
  @IsOptional()
  @IsString()
  @MaxLength(140)
  heading?: string;

  @IsString()
  @MinLength(1)
  content: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
