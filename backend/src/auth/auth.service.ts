import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { LoginCode, LoginCodeDocument } from './schemas/login-code.schema';
import { RequestCodeDto } from './dto/request-code.dto';
import { VerifyCodeDto } from './dto/verify-code.dto';

@Injectable()
export class AuthService {
  private readonly CODE_SECRET =
    process.env.CODE_SECRET || 'default-secret-change-in-production';
  private readonly CODE_EXPIRY_MINUTES = 10;

  constructor(
    @InjectModel(LoginCode.name)
    private loginCodeModel: Model<LoginCodeDocument>,
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  private hashCode(code: string): string {
    return crypto
      .createHash('sha256')
      .update(code + this.CODE_SECRET)
      .digest('hex');
  }

  private generateCode(): string {
    // Generate 6-digit numeric code
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async requestCode(dto: RequestCodeDto): Promise<{ ok: boolean }> {
    const email = dto.email.trim().toLowerCase();

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new BadRequestException('Invalid email format');
    }

    // Find or create user
    await this.usersService.findOrCreateByEmail(email);

    // Generate code
    const code = this.generateCode();
    const codeHash = this.hashCode(code);

    // Create login code document
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + this.CODE_EXPIRY_MINUTES);

    await this.loginCodeModel.create({
      email,
      codeHash,
      expiresAt,
      used: false,
    });

    // For MVP: log code to console (in production, send via email)
    console.log(`[LOGIN CODE] ${email}: ${code}`);

    return { ok: true };
  }

  async verifyCode(dto: VerifyCodeDto): Promise<{
    accessToken: string;
    user: { id: string; email: string };
  }> {
    const email = dto.email.trim().toLowerCase();
    const code = dto.code;
    const codeHash = this.hashCode(code);

    // Find valid, unused code
    const loginCode = await this.loginCodeModel
      .findOne({
        email,
        codeHash,
        used: false,
        expiresAt: { $gt: new Date() },
      })
      .exec();

    if (!loginCode) {
      throw new UnauthorizedException('Invalid or expired code');
    }

    // Mark code as used
    loginCode.used = true;
    await loginCode.save();

    // Find user
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Generate JWT
    const payload = { sub: user._id.toString(), email: user.email };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user._id.toString(),
        email: user.email,
      },
    };
  }
}
