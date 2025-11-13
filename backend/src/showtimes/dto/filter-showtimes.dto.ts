import { IsOptional, IsString, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class FilterShowtimesDto {
  @ApiPropertyOptional({
    example: 'a12f3b45-c67d-89e0-f123-4567890abcde',
    description: 'Optional movie ID to filter showtimes by a specific movie',
  })
  @IsOptional()
  @IsString()
  movieId?: string;

  @ApiPropertyOptional({
    example: 'b98d7c65-f123-4e67-9a01-23456789abcd',
    description: 'Optional hall ID to filter showtimes by a specific hall',
  })
  @IsOptional()
  @IsString()
  hallId?: string;

  @ApiPropertyOptional({
    example: '2025-11-12',
    description:
      'Optional date (YYYY-MM-DD) to filter showtimes on a specific day',
  })
  @IsOptional()
  @IsDateString()
  date?: string;
}
