import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateChunkDto } from './dto/create-chunk.dto';
import { CreateMemoryDto } from './dto/create-memory.dto';
import { QueryMemoriesDto } from './dto/query-memories.dto';
import { ReorderChunksDto } from './dto/reorder-chunks.dto';
import { UpdateChunkDto } from './dto/update-chunk.dto';
import { UpdateMemoryDto } from './dto/update-memory.dto';
import { MemoriesService } from './memories.service';

@Controller('memories')
@UseGuards(JwtAuthGuard)
export class MemoriesController {
  constructor(private readonly memoriesService: MemoriesService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryMemoriesDto,
  ) {
    return this.memoriesService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.memoriesService.findOne(user.id, id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMemoryDto,
  ) {
    return this.memoriesService.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateMemoryDto,
  ) {
    return this.memoriesService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.memoriesService.remove(user.id, id);
  }

  // --- Nested Chunks CRUD ---

  @Get(':id/chunks')
  listChunks(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') memoryId: string,
  ) {
    return this.memoriesService.listChunks(user.id, memoryId);
  }

  @Post(':id/chunks')
  addChunk(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') memoryId: string,
    @Body() dto: CreateChunkDto,
  ) {
    return this.memoriesService.addChunk(user.id, memoryId, dto);
  }

  @Patch(':id/chunks/:chunkId')
  updateChunk(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') memoryId: string,
    @Param('chunkId') chunkId: string,
    @Body() dto: UpdateChunkDto,
  ) {
    return this.memoriesService.updateChunk(user.id, memoryId, chunkId, dto);
  }

  @Delete(':id/chunks/:chunkId')
  removeChunk(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') memoryId: string,
    @Param('chunkId') chunkId: string,
  ) {
    return this.memoriesService.removeChunk(user.id, memoryId, chunkId);
  }

  @Put(':id/chunks/reorder')
  reorderChunks(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') memoryId: string,
    @Body() dto: ReorderChunksDto,
  ) {
    return this.memoriesService.reorderChunks(user.id, memoryId, dto);
  }
}
