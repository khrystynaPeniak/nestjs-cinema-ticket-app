import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { ShowtimesService } from './showtimes.service';
import { CreateShowtimeDto } from './dto/create-showtime.dto';
import { UpdateShowtimeDto } from './dto/update-showtime.dto';
import { FilterShowtimesDto } from './dto/filter-showtimes.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Showtimes')
@Controller('showtimes')
export class ShowtimesController {
  constructor(private readonly showtimesService: ShowtimesService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new showtime' })
  @ApiResponse({
    status: 201,
    description: 'The showtime has been successfully created.',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createShowtimeDto: CreateShowtimeDto) {
    return this.showtimesService.create(createShowtimeDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all showtimes with optional filters' })
  @ApiQuery({
    name: 'movieId',
    required: false,
    type: String,
    description: 'Filter by movie ID',
  })
  @ApiQuery({
    name: 'hallId',
    required: false,
    type: String,
    description: 'Filter by hall ID',
  })
  @ApiQuery({
    name: 'date',
    required: false,
    type: String,
    description: 'Filter by date (YYYY-MM-DD)',
  })
  findAll(@Query() filters: FilterShowtimesDto) {
    return this.showtimesService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a showtime by ID' })
  @ApiParam({ name: 'id', type: String, description: 'Showtime ID' })
  @ApiResponse({ status: 404, description: 'Showtime not found' })
  findOne(@Param('id') id: string) {
    return this.showtimesService.findOne(id);
  }

  @Get(':id/available-seats')
  @ApiOperation({ summary: 'Get available seats for a specific showtime' })
  @ApiParam({ name: 'id', type: String, description: 'Showtime ID' })
  getAvailableSeats(@Param('id') id: string) {
    return this.showtimesService.getAvailableSeats(id);
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a showtime by ID' })
  @ApiParam({ name: 'id', type: String, description: 'Showtime ID' })
  update(
    @Param('id') id: string,
    @Body() updateShowtimeDto: UpdateShowtimeDto,
  ) {
    return this.showtimesService.update(id, updateShowtimeDto);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a showtime by ID' })
  @ApiParam({ name: 'id', type: String, description: 'Showtime ID' })
  remove(@Param('id') id: string) {
    return this.showtimesService.remove(id);
  }
}
