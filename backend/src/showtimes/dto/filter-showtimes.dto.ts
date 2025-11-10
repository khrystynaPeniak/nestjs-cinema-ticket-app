import { IsOptional, IsString, IsDateString } from 'class-validator';

export class FilterShowtimesDto {
  @IsOptional()
  @IsString()
  movieId?: string;

  @IsOptional()
  @IsString()
  hallId?: string;

  @IsOptional()
  @IsDateString()
  date?: string;
}
