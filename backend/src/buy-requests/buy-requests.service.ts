import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  BuyRequest,
  BuyRequestDocument,
  BuyRequestStatus,
} from './schemas/buy-request.schema';
import { CreateBuyRequestDto } from './dto/create-buy-request.dto';
import { UpdateBuyRequestDto } from './dto/update-buy-request.dto';
import { UpdateMyRequestDto } from '../me/dto/update-my-request.dto';
import { ModelPricesService } from '../model-prices/model-prices.service';

@Injectable()
export class BuyRequestsService {
  constructor(
    @InjectModel(BuyRequest.name)
    private buyRequestModel: Model<BuyRequestDocument>,
    private modelPricesService: ModelPricesService,
  ) {}

  async create(createBuyRequestDto: CreateBuyRequestDto): Promise<BuyRequest> {
    // Fetch the model price to include its details in the request
    const modelPrice = await this.modelPricesService.findOne(
      createBuyRequestDto.modelPriceId,
    );

    if (!modelPrice) {
      throw new NotFoundException('Model price not found');
    }

    if (!modelPrice.isActive) {
      throw new NotFoundException('Model price is not active');
    }

    // Create buy request with model price details
    const now = new Date();
    const buyRequestData = {
      ...createBuyRequestDto,
      deviceCategory: modelPrice.category,
      modelCode: modelPrice.modelCode,
      modelName: modelPrice.modelName,
      storageGb: modelPrice.storageGb,
      color: modelPrice.color,
      buyPrice: modelPrice.buyPrice,
      currency: modelPrice.currency,
      status: 'pending' as BuyRequestStatus,
      statusHistory: [
        { status: 'pending' as BuyRequestStatus, changedAt: now },
      ],
    };

    const created = new this.buyRequestModel(buyRequestData);
    return created.save();
  }

  async findAll(status?: BuyRequestStatus): Promise<BuyRequest[]> {
    const query = status ? { status } : {};
    return this.buyRequestModel.find(query).sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<BuyRequest> {
    return this.buyRequestModel.findById(id).exec();
  }

  async update(
    id: string,
    updateBuyRequestDto: UpdateBuyRequestDto,
  ): Promise<BuyRequest> {
    const request = await this.buyRequestModel.findById(id).exec();

    if (!request) {
      throw new NotFoundException('요청을 찾을 수 없습니다.');
    }

    // Track status change if status is being updated
    if (
      updateBuyRequestDto.status !== undefined &&
      updateBuyRequestDto.status !== request.status
    ) {
      request.status = updateBuyRequestDto.status;
      request.statusHistory = request.statusHistory || [];
      request.statusHistory.push({
        status: updateBuyRequestDto.status,
        changedAt: new Date(),
      });
    }

    // Update other fields
    if (updateBuyRequestDto.adminNotes !== undefined) {
      request.adminNotes = updateBuyRequestDto.adminNotes;
    }
    if (updateBuyRequestDto.finalPrice !== undefined) {
      request.finalPrice = updateBuyRequestDto.finalPrice;
    }

    return request.save();
  }

  async remove(id: string): Promise<void> {
    await this.buyRequestModel.findByIdAndDelete(id).exec();
  }

  async findByEmail(email: string): Promise<BuyRequest[]> {
    const normalizedEmail = email.trim().toLowerCase();
    return this.buyRequestModel
      .find({ customerEmail: normalizedEmail })
      .sort({ createdAt: -1 })
      .exec();
  }

  async updateByUser(
    id: string,
    email: string,
    dto: UpdateMyRequestDto,
  ): Promise<BuyRequest> {
    const normalizedEmail = email.trim().toLowerCase();
    const request = await this.buyRequestModel
      .findOne({ _id: id, customerEmail: normalizedEmail })
      .exec();

    if (!request) {
      throw new NotFoundException('해당 신청을 찾을 수 없습니다.');
    }

    // Only allow update when status is 'approved'
    if (request.status !== 'approved') {
      throw new ForbiddenException('승인된 신청만 수정할 수 있습니다.');
    }

    if (dto.bankName !== undefined) request.bankName = dto.bankName;
    if (dto.bankAccount !== undefined) request.bankAccount = dto.bankAccount;
    if (dto.bankHolder !== undefined) request.bankHolder = dto.bankHolder;

    if (dto.shippingMethod !== undefined)
      request.shippingMethod = dto.shippingMethod;
    if (dto.shippingTrackingCode !== undefined)
      request.shippingTrackingCode = dto.shippingTrackingCode;
    if (dto.shippingTrackingUrl !== undefined)
      request.shippingTrackingUrl = dto.shippingTrackingUrl;

    // If any shipping field is provided, update shippingSubmittedAt
    if (
      dto.shippingMethod !== undefined ||
      dto.shippingTrackingCode !== undefined ||
      dto.shippingTrackingUrl !== undefined
    ) {
      request.shippingSubmittedAt = new Date();
    }

    return request.save();
  }

  async markAsPaid(id: string): Promise<BuyRequest> {
    const request = await this.buyRequestModel.findById(id).exec();

    if (!request) {
      throw new NotFoundException('요청을 찾을 수 없습니다.');
    }

    // Enforce that it must be approved
    if (request.status !== 'approved') {
      throw new BadRequestException(
        'approved 상태에서만 입금 완료 처리할 수 있습니다.',
      );
    }

    // Optionally check that bank and shipping info are present
    const hasBankInfo =
      !!request.bankName && !!request.bankAccount && !!request.bankHolder;
    const hasShippingInfo =
      !!request.shippingMethod &&
      !!request.shippingTrackingCode &&
      !!request.shippingTrackingUrl;

    if (!hasBankInfo || !hasShippingInfo) {
      throw new BadRequestException(
        '입금 정보와 배송 정보가 모두 제출된 경우에만 입금 완료 처리할 수 있습니다.',
      );
    }

    request.status = 'paid';
    request.statusHistory = request.statusHistory || [];
    request.statusHistory.push({
      status: 'paid',
      changedAt: new Date(),
    });
    return request.save();
  }
}
