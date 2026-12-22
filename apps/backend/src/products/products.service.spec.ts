import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service.js';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service.js';

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: ConfigService, useValue: { get: () => undefined } },
        { provide: DatabaseService, useValue: { db: {} } },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
