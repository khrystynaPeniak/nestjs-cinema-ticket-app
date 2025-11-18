import { IsString, IsDateString, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateShowtimeDto {
  @ApiProperty({
    example: 'a12f3b45-c67d-89e0-f123-4567890abcde',
    description: 'ID of the movie for which the showtime is being created',
  })
  @IsString()
  movieId: string;

  @ApiProperty({
    example: 'b98d7c65-f123-4e67-9a01-23456789abcd',
    description: 'ID of the hall where the showtime will take place',
  })
  @IsString()
  hallId: string;

  @ApiProperty({
    example: '2025-11-12T19:30:00Z',
    description: 'Start date and time of the showtime (ISO 8601 format)',
  })
  @IsDateString()
  startTime: string;

  @ApiProperty({
    example: 150,
    description: 'Base ticket price for this showtime',
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  basePrice: number;
}
