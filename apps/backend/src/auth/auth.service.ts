import { ERROR_MESSAGES } from '../common/messages/errors.js';
import {
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { createHash, randomBytes } from 'node:crypto';
import type { AdminUser } from '@cake-shop/shared';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import { adminSessions, adminUsers } from '../database/schema/auth.schema.js';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();

  constructor(
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService,
  ) {}

  async verifyGoogleCredential(credential: string) {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID')?.trim();
    if (!clientId) {
      throw new ServiceUnavailableException(
        ERROR_MESSAGES.auth.googleNotConfigured,
      );
    }

    const ticket = await this.googleClient
      .verifyIdToken({
        idToken: credential,
        audience: clientId,
      })
      .catch(() => {
        throw new UnauthorizedException(
          ERROR_MESSAGES.auth.invalidGoogleCredential,
        );
      });

    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedException(
        ERROR_MESSAGES.auth.googleIdentityUnverified,
      );
    }

    return {
      googleSub: payload.sub,
      email: payload.email,
      emailAuthoritative:
        payload.email.toLowerCase().endsWith('@gmail.com') ||
        Boolean(payload.hd),
    };
  }

  async authorizeAdmin(credential: string): Promise<AdminUser> {
    const identity = await this.verifyGoogleCredential(credential);
    const db = this.databaseService.db;
    const adminFields = {
      id: adminUsers.id,
      email: adminUsers.email,
      name: adminUsers.name,
      isActive: adminUsers.isActive,
    };

    const findBoundAdmin = async () => {
      const [admin] = await db
        .select(adminFields)
        .from(adminUsers)
        .where(eq(adminUsers.googleSub, identity.googleSub));
      return admin;
    };

    const boundAdmin = await findBoundAdmin();
    if (boundAdmin) {
      if (!boundAdmin.isActive) {
        throw new ForbiddenException(ERROR_MESSAGES.auth.adminAccessDenied);
      }
      return {
        id: boundAdmin.id,
        email: boundAdmin.email,
        name: boundAdmin.name,
      };
    }

    // First sign-in can bind only an active, pre-authorized unbound account.
    if (!identity.emailAuthoritative) {
      throw new ForbiddenException(ERROR_MESSAGES.auth.adminAccessDenied);
    }

    const [newlyBoundAdmin] = await db
      .update(adminUsers)
      .set({ googleSub: identity.googleSub })
      .where(
        and(
          eq(adminUsers.email, identity.email),
          eq(adminUsers.isActive, true),
          isNull(adminUsers.googleSub),
        ),
      )
      .returning(adminFields);

    // A concurrent sign-in by the same Google account may have bound it first.
    const admin = newlyBoundAdmin ?? (await findBoundAdmin());
    if (!admin?.isActive) {
      throw new ForbiddenException(ERROR_MESSAGES.auth.adminAccessDenied);
    }

    return { id: admin.id, email: admin.email, name: admin.name };
  }

  async createSession(adminUserId: number): Promise<{
    sessionToken: string;
    expiresAt: Date;
  }> {
    const sessionToken = randomBytes(32).toString('hex');
    const tokenHash = this.hashSessionToken(sessionToken);
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

    await this.databaseService.db.insert(adminSessions).values({
      adminUserId,
      tokenHash,
      expiresAt,
    });

    return { sessionToken, expiresAt };
  }

  async validateSession(sessionToken: string | undefined): Promise<AdminUser> {
    // Reject missing or malformed session tokens with HTTP 401.
    if (!sessionToken || !/^[a-f0-9]{64}$/.test(sessionToken)) {
      throw new UnauthorizedException(ERROR_MESSAGES.auth.invalidSession);
    }

    // Hash the cookie token to match the hash stored in the database.
    const tokenHash = this.hashSessionToken(sessionToken);
    // Retrieve the administrator associated with the session.
    const [admin] = await this.databaseService.db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        name: adminUsers.name,
      })
      .from(adminSessions)
      .innerJoin(adminUsers, eq(adminSessions.adminUserId, adminUsers.id))
      .where(
        and(
          // The session token must match an existing session.
          eq(adminSessions.tokenHash, tokenHash),
          // Expired sessions are rejected.
          gt(adminSessions.expiresAt, new Date()),
          // Disabled administrator accounts are rejected.
          eq(adminUsers.isActive, true),
        ),
      );

    // Unknown tokens, expired sessions, and disabled accounts return HTTP 401.
    if (!admin) {
      throw new UnauthorizedException(ERROR_MESSAGES.auth.invalidSession);
    }

    // A valid session returns the authenticated administrator's identity.
    return admin;
  }

  async revokeSession(sessionToken: string | undefined): Promise<void> {
    // Allow logout to succeed even when the session is already absent.
    if (!sessionToken || !/^[a-f0-9]{64}$/.test(sessionToken)) {
      return;
    }

    const tokenHash = this.hashSessionToken(sessionToken);
    await this.databaseService.db
      .delete(adminSessions)
      .where(eq(adminSessions.tokenHash, tokenHash));
  }

  private hashSessionToken(sessionToken: string): string {
    return createHash('sha256').update(sessionToken).digest('hex');
  }
}
