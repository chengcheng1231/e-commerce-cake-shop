import { z } from "zod";

export const idSchema = z.int32().positive();

export const idParamSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(idSchema);
