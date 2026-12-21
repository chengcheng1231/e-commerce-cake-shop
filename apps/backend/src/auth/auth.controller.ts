import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { GoogleLoginRequest, LoginResponse } from '@cake-shop/shared';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';

@Controller('admin/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('google')
  @HttpCode(200)
  async login(
    @Body() body: GoogleLoginRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponse> {
    if (!request.is('application/json')) {
      throw new UnsupportedMediaTypeException('Expected application/json');
    }
    if (typeof body?.credential !== 'string' || !body.credential.trim()) {
      throw new BadRequestException('Google credential is required');
    }

    const admin = await this.authService.authorizeAdmin(body.credential);
    const { sessionToken, expiresAt } = await this.authService.createSession(
      admin.id,
    );

    response.cookie('admin_session', sessionToken, {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE !== 'false',
      sameSite: 'strict',
      path: '/api/admin',
      expires: expiresAt,
    });
    response.setHeader('Cache-Control', 'no-store');

    return admin;
  }
}
