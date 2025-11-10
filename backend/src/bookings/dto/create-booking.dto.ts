import { IsString, IsArray, ArrayMinSize } from 'class-validator';

export class CreateBookingDto {
  @IsString()
  showtimeId: string;

  @IsArray()
  @ArrayMinSize(1)
  seatIds: string[];
}
