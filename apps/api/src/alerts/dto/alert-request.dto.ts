import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested
} from 'class-validator';

export class AlertConditionsDto {
  @ApiPropertyOptional({ type: [String], example: ['earthquake'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keywords?: string[];

  @ApiPropertyOptional({ example: 'Alps' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: 4, minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minSeverity?: number;

  @ApiPropertyOptional({ example: 'ACME' })
  @IsOptional()
  @IsString()
  symbol?: string;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsNumber()
  minPercentageChange?: number;
}

export class AlertChannelDto {
  @ApiProperty({ enum: ['email', 'slack'], example: 'email' })
  @IsIn(['email', 'slack'])
  providerType!: 'email' | 'slack';

  @ApiProperty({ example: 'user@example.com' })
  @IsString()
  destination!: string;
}

export class AlertCreateRequestDto {
  @ApiProperty({ example: 'Earthquake alert' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 'natural_disaster' })
  @IsString()
  category!: string;

  @ApiProperty({ type: AlertConditionsDto })
  @ValidateNested()
  @Type(() => AlertConditionsDto)
  conditions!: AlertConditionsDto;

  @ApiProperty({ type: [AlertChannelDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AlertChannelDto)
  channels!: AlertChannelDto[];
}

export class AlertUpdateRequestDto extends PartialType(AlertCreateRequestDto) {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
