import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { idParamSchema } from '@cake-shop/shared/schemas/common';
import { ERROR_MESSAGES } from '../messages/errors.js';

class IdParamPipe implements PipeTransform<unknown, number> {
  constructor(private readonly message: string) {}

  transform(value: unknown): number {
    const result = idParamSchema.safeParse(value);
    if (!result.success) throw new BadRequestException(this.message);
    return result.data;
  }
}

export const productIdPipe = new IdParamPipe(ERROR_MESSAGES.product.invalidId);
export const categoryIdPipe = new IdParamPipe(
  ERROR_MESSAGES.category.invalidId,
);
