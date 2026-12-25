import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'InternalServerError';
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      error = exception.name;
      const payload = exception.getResponse();
      message =
        typeof payload === 'string'
          ? payload
          : ((payload as { message?: string | string[] }).message ??
            'Unexpected error');
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      error = `DatabaseError(${exception.code})`;
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'A record with that unique value already exists.';
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'Requested record was not found.';
      } else if (exception.code === 'P2021') {
        status = HttpStatus.SERVICE_UNAVAILABLE;
        message =
          'Database tables are not initialized yet. Run `npx prisma db push` inside backend/.';
      } else {
        this.logger.error(
          `Prisma error ${exception.code}: ${exception.message}`,
          exception.stack,
        );
      }
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    }

    res.status(status).json({
      statusCode: status,
      error,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}
