import { IsString, IsArray, ArrayMinSize } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({
    description: 'film id',
    example: 'showtime_12345',
  })
  @IsString()
  showtimeId: string;

  @ApiProperty({
    example: ['seat_1', 'seat_2'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1)
  seatIds: string[];
}
