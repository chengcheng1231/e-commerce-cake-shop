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
import { and, eq, isNull } from 'drizzle-orm';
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
      throw new ServiceUnavailableException('Google sign-in is not configured');
    }

    const ticket = await this.googleClient
      .verifyIdToken({
        idToken: credential,
        audience: clientId,
      })
      .catch(() => {
        throw new UnauthorizedException('Invalid Google credential');
      });

    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      throw new UnauthorizedException('Google identity could not be verified');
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
        throw new ForbiddenException('Admin access denied');
      }
      return {
        id: boundAdmin.id,
        email: boundAdmin.email,
        name: boundAdmin.name,
      };
    }

    // First sign-in can bind only an active, pre-authorized unbound account.
    if (!identity.emailAuthoritative) {
      throw new ForbiddenException('Admin access denied');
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
      throw new ForbiddenException('Admin access denied');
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

  private hashSessionToken(sessionToken: string): string {
    return createHash('sha256').update(sessionToken).digest('hex');
  }
}
