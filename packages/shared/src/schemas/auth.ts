import { z } from "zod";

export const googleLoginSchema = z.object({
  credential: z.string().refine((value) => value.trim().length > 0),
});

export type GoogleLoginRequest = z.infer<typeof googleLoginSchema>;
