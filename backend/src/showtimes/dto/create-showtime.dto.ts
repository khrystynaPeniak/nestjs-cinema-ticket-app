import { IsString, IsDateString, IsNumber, Min } from 'class-validator';

export class CreateShowtimeDto {
  @IsString()
  movieId: string;

  @IsString()
  hallId: string;

  @IsDateString()
  startTime: string;

  @IsNumber()
  @Min(0)
  basePrice: number;
}
