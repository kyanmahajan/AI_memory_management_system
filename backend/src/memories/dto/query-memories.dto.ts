import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { MemoryScope, MemoryStatus, MemoryType } from '@prisma/client';

export class QueryMemoriesDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsEnum(MemoryStatus)
  status?: MemoryStatus;

  @IsOptional()
  @IsEnum(MemoryScope)
  scope?: MemoryScope;

  @IsOptional()
  @IsEnum(MemoryType)
  type?: MemoryType;

  @IsOptional()
  @IsString()
  tag?: string;
}
