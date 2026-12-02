import { HttpException, HttpStatus } from '@nestjs/common';

export function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpException('Request body must be an object', HttpStatus.BAD_REQUEST);
  }
  return value as Record<string, unknown>;
}
