import { ArrayMinSize, IsArray, IsUUID } from 'class-validator';

export class ReorderChunksDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('all', { each: true })
  chunkIds: string[];
}
