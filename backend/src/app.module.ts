import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';
import { McpModule } from './mcp/mcp.module';
import { MemoriesModule } from './memories/memories.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProjectsModule } from './projects/projects.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    MemoriesModule,
    ApiKeysModule,
    McpModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
