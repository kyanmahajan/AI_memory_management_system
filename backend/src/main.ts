import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Trust Render / reverse-proxy headers so x-forwarded-proto=https resolves accurately
  app.set('trust proxy', 1);

  // Keep OAuth 2.1 discovery & endpoints at origin root (required by RFC 8414 / RFC 9728)
  app.setGlobalPrefix('v1', {
    exclude: [
      '.well-known/oauth-protected-resource',
      '.well-known/oauth-protected-resource/v1/mcp',
      '.well-known/oauth-authorization-server',
      'oauth/register',
      'oauth/authorize',
      'oauth/token',
    ],
  });
  app.use(cookieParser());

  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());

  const port = Number(process.env.PORT) || 4000;
  await app.listen(port, '0.0.0.0');
  console.log(`MemLayer API running on http://0.0.0.0:${port}/v1`);
}

bootstrap();
