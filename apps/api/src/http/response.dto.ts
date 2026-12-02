import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorDetailDto {
  @ApiProperty({ example: 'channels.0.destination' })
  field!: string;

  @ApiProperty({ example: 'Invalid email destination' })
  message!: string;
}

export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code!: string;

  @ApiProperty({ example: 'Request validation failed' })
  message!: string;

  @ApiPropertyOptional({ type: [ErrorDetailDto] })
  details?: ErrorDetailDto[];

  @ApiPropertyOptional({ example: '/alerts' })
  path?: string;
}

export class StatusResponseDto {
  @ApiProperty({ example: 'deleted' })
  status!: string;

  @ApiPropertyOptional({ example: 2 })
  hidden?: number;
}

export class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  status!: string;

  @ApiProperty({ example: 'local' })
  providerMode!: string;
}
