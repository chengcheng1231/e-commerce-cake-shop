import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { AdminUser } from '@cake-shop/shared';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import { readSessionToken } from './session-cookie.js';

export interface AdminRequest extends Request {
  admin?: AdminUser;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AdminRequest>();

    // Read the session token from the incoming Cookie header.
    const sessionToken = readSessionToken(request);

    // Reject invalid sessions and attach the authenticated admin to the request.
    request.admin = await this.authService.validateSession(sessionToken);

    return true;
  }
}
