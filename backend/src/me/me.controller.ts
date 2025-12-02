import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { BuyRequestsService } from '../buy-requests/buy-requests.service';
import { UserJwtAuthGuard } from '../auth/guards/user-jwt-auth.guard';
import { UpdateMyRequestDto } from './dto/update-my-request.dto';

@Controller('me')
export class MeController {
  constructor(private readonly buyRequestsService: BuyRequestsService) {}

  @UseGuards(UserJwtAuthGuard)
  @Get('requests')
  async getMyRequests(@Req() req: any) {
    const userEmail = req.user.email;
    const requests = await this.buyRequestsService.findByEmail(userEmail);
    return requests;
  }

  @UseGuards(UserJwtAuthGuard)
  @Patch('requests/:id')
  async updateMyRequest(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: UpdateMyRequestDto,
  ) {
    const email = req.user.email;
    return this.buyRequestsService.updateByUser(id, email, dto);
  }
}
