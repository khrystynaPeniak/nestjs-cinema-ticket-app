import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { CreateShowtimeDto } from './dto/create-showtime.dto';
import { UpdateShowtimeDto } from './dto/update-showtime.dto';
import { FilterShowtimesDto } from './dto/filter-showtimes.dto';
import type { Prisma } from '@prisma/client';

@Injectable()
export class ShowtimesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateShowtimeDto) {
    const movie = await this.prisma.movie.findUnique({
      where: { id: dto.movieId },
    });

    if (!movie) {
      throw new NotFoundException('Movie not found');
    }

    const hall = await this.prisma.hall.findUnique({
      where: { id: dto.hallId },
    });

    if (!hall) {
      throw new NotFoundException('Hall not found');
    }

    const startTime = new Date(dto.startTime);
    const endTime = new Date(startTime.getTime() + movie.duration * 60000);

    // Перевірка конфліктів з іншими сеансами
    const conflictingShowtime = await this.prisma.showtime.findFirst({
      where: {
        hallId: dto.hallId,
        OR: [
          {
            AND: [
              { startTime: { lte: startTime } },
              { endTime: { gt: startTime } },
            ],
          },
          {
            AND: [
              { startTime: { lt: endTime } },
              { endTime: { gte: endTime } },
            ],
          },
        ],
      },
    });

    if (conflictingShowtime) {
      throw new BadRequestException('Hall is not available at this time');
    }

    return this.prisma.showtime.create({
      data: {
        movieId: dto.movieId,
        hallId: dto.hallId,
        startTime,
        endTime,
        basePrice: dto.basePrice,
      },
      include: {
        movie: true,
        hall: true,
      },
    });
  }

  async findAll(filters: FilterShowtimesDto) {
    const where: Prisma.ShowtimeWhereInput = {
      startTime: { gte: new Date() },
    };

    if (filters.movieId) {
      where.movieId = filters.movieId;
    }

    if (filters.hallId) {
      where.hallId = filters.hallId;
    }

    if (filters.date) {
      const date = new Date(filters.date);
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      where.startTime = {
        gte: date,
        lt: nextDay,
      };
    }

    return this.prisma.showtime.findMany({
      where,
      include: {
        movie: true,
        hall: {
          select: {
            id: true,
            name: true,
            totalSeats: true,
          },
        },
      },
      orderBy: { startTime: 'asc' },
    });
  }

  async findOne(id: string) {
    const showtime = await this.prisma.showtime.findUnique({
      where: { id },
      include: {
        movie: true,
        hall: {
          include: {
            seats: true,
          },
        },
      },
    });

    if (!showtime) {
      throw new NotFoundException('Showtime not found');
    }

    return showtime;
  }

  async getAvailableSeats(id: string) {
    const showtime = await this.findOne(id);

    const bookedSeats = await this.prisma.bookingSeat.findMany({
      where: {
        booking: {
          showtimeId: id,
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
      },
      select: {
        seatId: true,
      },
    });

    const bookedSeatIds = new Set(bookedSeats.map((bs) => bs.seatId));

    const seatsWithAvailability = showtime.hall.seats.map((seat) => ({
      ...seat,
      isAvailable: !bookedSeatIds.has(seat.id),
      price:
        seat.type === 'VIP' ? showtime.basePrice * 1.5 : showtime.basePrice,
    }));

    return {
      showtime: {
        id: showtime.id,
        startTime: showtime.startTime,
        movie: showtime.movie,
        hall: {
          id: showtime.hall.id,
          name: showtime.hall.name,
        },
      },
      seats: seatsWithAvailability,
    };
  }

  async update(id: string, dto: UpdateShowtimeDto) {
    await this.findOne(id);

    const updateData: Prisma.ShowtimeUpdateInput = {
      ...dto,
      ...(dto.startTime && { startTime: new Date(dto.startTime) }),
    };

    return this.prisma.showtime.update({
      where: { id },
      data: updateData,
      include: {
        movie: true,
        hall: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.showtime.delete({
      where: { id },
    });
  }
}
