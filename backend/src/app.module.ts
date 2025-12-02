import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ModelPricesModule } from './model-prices/model-prices.module';
import { BuyRequestsModule } from './buy-requests/buy-requests.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { MeModule } from './me/me.module';

@Module({
  imports: [
    MongooseModule.forRoot(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/electronics-buy',
    ),
    ModelPricesModule,
    BuyRequestsModule,
    UsersModule,
    AuthModule,
    MeModule,
  ],
})
export class AppModule {}
