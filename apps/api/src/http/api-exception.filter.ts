import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus
} from '@nestjs/common';
import { Request, Response } from 'express';

function errorCode(status: number): string {
  if (status === HttpStatus.BAD_REQUEST) return 'VALIDATION_ERROR';
  if (status === HttpStatus.UNAUTHORIZED) return 'UNAUTHENTICATED';
  if (status === HttpStatus.FORBIDDEN) return 'FORBIDDEN';
  if (status === HttpStatus.NOT_FOUND) return 'NOT_FOUND';
  if (status === HttpStatus.CONFLICT) return 'CONFLICT';
  return status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED';
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;
    const raw = exception instanceof HttpException ? exception.getResponse() : undefined;
    const message = typeof raw === 'string'
      ? raw
      : raw && typeof raw === 'object' && 'message' in raw
        ? Array.isArray(raw.message) ? 'Request validation failed' : String(raw.message)
        : exception instanceof Error ? exception.message : 'Unexpected server error';
    const details = raw && typeof raw === 'object' && 'message' in raw && Array.isArray(raw.message)
      ? raw.message.map((entry) => ({ field: '', message: String(entry) }))
      : undefined;

    response.status(status).json({
      statusCode: status,
      code: errorCode(status),
      message: status >= 500 ? 'Unexpected server error' : message,
      ...(details ? { details } : {}),
      path: request.url
    });
  }
}
