import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsService } from './projects.service';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.projectsService.findAll(user.id);
  }

  @Get('chunks')
  listAllChunks(
    @CurrentUser() user: AuthenticatedUser,
    @Query('projectId') projectId?: string,
    @Query('q') q?: string,
  ) {
    return this.projectsService.listChunks(user.id, projectId, q);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.projectsService.findOne(user.id, id);
  }

  @Get(':id/chunks')
  listProjectChunks(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') projectId: string,
    @Query('q') q?: string,
  ) {
    return this.projectsService.listChunks(user.id, projectId, q);
  }

  @Post(':id/chunks')
  createProjectChunk(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') projectId: string,
    @Body()
    body: {
      heading: string;
      description?: string;
      subheading?: string;
      content?: string;
      sections?: { subheading: string; content: string }[];
    },
  ) {
    return this.projectsService.createChunk(user.id, projectId, body);
  }

  @Patch(':id/chunks/:chunkId')
  updateProjectChunk(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') projectId: string,
    @Param('chunkId') chunkId: string,
    @Body() body: { heading?: string; description?: string },
  ) {
    return this.projectsService.updateChunk(user.id, projectId, chunkId, body);
  }

  @Delete(':id/chunks/:chunkId')
  deleteProjectChunk(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') projectId: string,
    @Param('chunkId') chunkId: string,
  ) {
    return this.projectsService.deleteChunk(user.id, projectId, chunkId);
  }

  @Post(':id/chunks/:chunkId/sections')
  addChunkSection(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') projectId: string,
    @Param('chunkId') chunkId: string,
    @Body() body: { subheading: string; content: string },
  ) {
    return this.projectsService.addSection(user.id, projectId, chunkId, body);
  }

  @Patch(':id/chunks/:chunkId/sections/:sectionId')
  updateChunkSection(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') projectId: string,
    @Param('chunkId') chunkId: string,
    @Param('sectionId') sectionId: string,
    @Body() body: { subheading?: string; content?: string },
  ) {
    return this.projectsService.updateSection(
      user.id,
      projectId,
      chunkId,
      sectionId,
      body,
    );
  }

  @Delete(':id/chunks/:chunkId/sections/:sectionId')
  deleteChunkSection(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') projectId: string,
    @Param('chunkId') chunkId: string,
    @Param('sectionId') sectionId: string,
  ) {
    return this.projectsService.deleteSection(
      user.id,
      projectId,
      chunkId,
      sectionId,
    );
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProjectDto,
  ) {
    return this.projectsService.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.projectsService.remove(user.id, id);
  }
}
