import { ERROR_MESSAGES } from '../common/messages/errors.js';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UnsupportedMediaTypeException,
  UseGuards,
} from '@nestjs/common';
import type {
  GoogleLoginRequest,
  LoginResponse,
  MeResponse,
} from '@cake-shop/shared';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { AuthGuard, type AdminRequest } from './auth.guard.js';
import {
  readSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from './session-cookie.js';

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
      throw new UnsupportedMediaTypeException(ERROR_MESSAGES.auth.expectedJson);
    }
    if (typeof body?.credential !== 'string' || !body.credential.trim()) {
      throw new BadRequestException(
        ERROR_MESSAGES.auth.googleCredentialRequired,
      );
    }

    const admin = await this.authService.authorizeAdmin(body.credential);
    const { sessionToken, expiresAt } = await this.authService.createSession(
      admin.id,
    );

    response.cookie(SESSION_COOKIE_NAME, sessionToken, {
      ...sessionCookieOptions(),
      expires: expiresAt,
    });
    response.setHeader('Cache-Control', 'no-store');

    return admin;
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @Header('Cache-Control', 'no-store')
  me(@Req() request: AdminRequest): MeResponse {
    if (!request.admin) {
      throw new UnauthorizedException(ERROR_MESSAGES.auth.invalidSession);
    }

    return request.admin;
  }

  @Post('logout')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    // Revoke the session before clearing the browser cookie.
    await this.authService.revokeSession(readSessionToken(request));
    response.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
  }
}
