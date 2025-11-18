import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingStatus } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateBookingDto) {
    return this.prisma.$transaction(async (tx) => {
      const showtime = await tx.showtime.findUnique({
        where: { id: dto.showtimeId },
        include: { hall: true },
      });

      if (!showtime) {
        throw new NotFoundException('Showtime not found');
      }

      if (showtime.startTime < new Date()) {
        throw new BadRequestException('Cannot book past showtimes');
      }

      const seats = await tx.seat.findMany({
        where: {
          id: { in: dto.seatIds },
          hallId: showtime.hallId,
        },
      });

      if (seats.length !== dto.seatIds.length) {
        throw new BadRequestException('Some seats not found or invalid');
      }

      const existingBookings = await tx.bookingSeat.findMany({
        where: {
          seatId: { in: dto.seatIds },
          booking: {
            showtimeId: dto.showtimeId,
            status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
          },
        },
      });

      if (existingBookings.length > 0) {
        throw new ConflictException('Some seats are already booked');
      }

      let totalPrice = 0;
      const bookingSeats = seats.map((seat) => {
        const price =
          seat.type === 'VIP' ? showtime.basePrice * 1.5 : showtime.basePrice;
        totalPrice += price;
        return {
          seatId: seat.id,
          price,
        };
      });

      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 15);

      const booking = await tx.booking.create({
        data: {
          userId,
          showtimeId: dto.showtimeId,
          totalPrice,
          status: BookingStatus.PENDING,
          expiresAt,
          seats: {
            createMany: {
              data: bookingSeats,
            },
          },
        },
        include: {
          seats: {
            include: {
              seat: true,
            },
          },
          showtime: {
            include: {
              movie: true,
              hall: true,
            },
          },
        },
      });

      return booking;
    });
  }

  async confirmBooking(userId: string, bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new BadRequestException('Not your booking');
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException('Booking is not pending');
    }

    if (booking.expiresAt < new Date()) {
      await this.prisma.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.EXPIRED },
      });
      throw new BadRequestException('Booking has expired');
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CONFIRMED },
      include: {
        seats: {
          include: {
            seat: true,
          },
        },
        showtime: {
          include: {
            movie: true,
            hall: true,
          },
        },
      },
    });
  }

  async getUserBookings(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        seats: {
          include: {
            seat: true,
          },
        },
        showtime: {
          include: {
            movie: true,
            hall: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        seats: {
          include: {
            seat: true,
          },
        },
        showtime: {
          include: {
            movie: true,
            hall: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new BadRequestException('Not your booking');
    }

    return booking;
  }

  async cancelBooking(userId: string, bookingId: string) {
    const booking = await this.findOne(userId, bookingId);

    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Booking already cancelled');
    }

    if (booking.status === BookingStatus.CONFIRMED) {
      const twoHoursBefore = new Date(booking.showtime.startTime);
      twoHoursBefore.setHours(twoHoursBefore.getHours() - 2);

      if (new Date() > twoHoursBefore) {
        throw new BadRequestException(
          'Cannot cancel booking less than 2 hours before showtime',
        );
      }
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CANCELLED },
    });
  }

  async expireOldBookings() {
    return this.prisma.booking.updateMany({
      where: {
        status: BookingStatus.PENDING,
        expiresAt: { lt: new Date() },
      },
      data: {
        status: BookingStatus.EXPIRED,
      },
    });
  }
}
