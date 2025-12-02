import { IsString, IsEnum, IsOptional, IsNumber } from 'class-validator';
import { BuyRequestStatus } from '../schemas/buy-request.schema';

export class UpdateBuyRequestDto {
  @IsEnum(['pending', 'approved', 'rejected', 'completed', 'paid'])
  @IsOptional()
  status?: BuyRequestStatus;

  @IsString()
  @IsOptional()
  adminNotes?: string;

  @IsNumber()
  @IsOptional()
  finalPrice?: number;
}
