import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsNumber, IsOptional, IsString } from 'class-validator';

export class NormalizedEventDto {
  @ApiProperty({ example: 'fixture-earthquake-1' })
  @IsString()
  sourceEventId!: string;

  @ApiProperty({ example: 'natural_disaster' })
  @IsString()
  category!: string;

  @ApiProperty({ example: 'Earthquake near the Alps' })
  @IsString()
  title!: string;

  @ApiProperty({ example: 'A deterministic demo event.' })
  @IsString()
  summary!: string;

  @ApiPropertyOptional({ example: 'Alps' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @IsNumber()
  severity?: number;

  @ApiPropertyOptional({ example: 'ACME' })
  @IsOptional()
  @IsString()
  symbol?: string;

  @ApiPropertyOptional({ example: 5.2 })
  @IsOptional()
  @IsNumber()
  percentageChange?: number;

  @ApiProperty({ example: '2026-12-02T18:00:00.000Z' })
  @IsISO8601()
  occurredAt!: string;
}
