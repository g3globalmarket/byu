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
import { BuyRequestsService } from './buy-requests.service';
import { CreateBuyRequestDto } from './dto/create-buy-request.dto';
import { UpdateBuyRequestDto } from './dto/update-buy-request.dto';
import { BuyRequestStatus } from './schemas/buy-request.schema';
import { AdminTokenGuard } from '../common/guards/admin-token.guard';

@Controller('buy-requests')
export class BuyRequestsController {
  constructor(private readonly buyRequestsService: BuyRequestsService) {}

  @Post()
  create(@Body() createBuyRequestDto: CreateBuyRequestDto) {
    return this.buyRequestsService.create(createBuyRequestDto);
  }

  @Get()
  @UseGuards(AdminTokenGuard)
  findAll(@Query('status') status?: BuyRequestStatus) {
    return this.buyRequestsService.findAll(status);
  }

  @Get(':id')
  @UseGuards(AdminTokenGuard)
  findOne(@Param('id') id: string) {
    return this.buyRequestsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(AdminTokenGuard)
  update(
    @Param('id') id: string,
    @Body() updateBuyRequestDto: UpdateBuyRequestDto,
  ) {
    return this.buyRequestsService.update(id, updateBuyRequestDto);
  }

  @Delete(':id')
  @UseGuards(AdminTokenGuard)
  remove(@Param('id') id: string) {
    return this.buyRequestsService.remove(id);
  }

  @Patch(':id/mark-paid')
  @UseGuards(AdminTokenGuard)
  markPaid(@Param('id') id: string) {
    return this.buyRequestsService.markAsPaid(id);
  }
}
