import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { ProductsModule } from './products/products.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { AuthModule } from './auth/auth.module.js';
import { resolve } from 'node:path';

const configModule = await ConfigModule.forRoot({
  isGlobal: true,
  envFilePath: [
    resolve(import.meta.dirname, '../.env'),
    resolve(import.meta.dirname, '../../../.env'),
  ],
});
const appKey = process.env.OBSERVE_APP_KEY;
const appSecret = process.env.OBSERVE_APP_SECRET;
const observeEnabled = Boolean(
  appKey?.trim() &&
    appSecret?.trim() &&
    appKey !== 'YOUR_APP_KEY' &&
    appSecret !== 'YOUR_APP_SECRET',
);
const { ObserveModule, ObserveInstrument } = createObserveModule();

export const observeInstrument = observeEnabled ? ObserveInstrument : undefined;

@Module({
  imports: [
    configModule,
    DatabaseModule,
    ...(observeEnabled && appKey && appSecret
      ? [ObserveModule.forRoot({ appKey, appSecret, serviceId: 'backend' })]
      : []),
    ProductsModule,
    CategoriesModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
