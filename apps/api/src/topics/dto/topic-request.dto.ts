import { ApiPropertyOptional, PartialType, ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUrl, Max, Min } from 'class-validator';

export class TopicCreateRequestDto {
  @ApiPropertyOptional({ example: 'breaking_news' })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiProperty({ example: 'Breaking news' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ example: 'Important global news events' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'https://events.example.test/feed' })
  @IsOptional()
  @IsUrl({ require_tld: false })
  apiUrl?: string;

  @ApiPropertyOptional({ example: 60, minimum: 10, maximum: 86400 })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(86400)
  pollIntervalSeconds?: number;

  @ApiPropertyOptional({ enum: ['bearer', 'api_key'], writeOnly: true })
  @IsOptional()
  @IsIn(['bearer', 'api_key'])
  credentialType?: 'bearer' | 'api_key';

  @ApiPropertyOptional({ writeOnly: true })
  @IsOptional()
  @IsString()
  credentialValue?: string;
}

export class TopicUpdateRequestDto extends PartialType(TopicCreateRequestDto) {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
