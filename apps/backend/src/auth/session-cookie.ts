import type { CookieOptions, Request } from 'express';

export const SESSION_COOKIE_NAME = 'admin_session';

export function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE !== 'false',
    sameSite: 'strict',
    path: '/api/admin',
  };
}

export function readSessionToken(request: Request): string | undefined {
  const prefix = `${SESSION_COOKIE_NAME}=`;
  const sessionCookies = request.headers.cookie
    ?.split(';')
    .map((cookie) => cookie.trim())
    .filter((cookie) => cookie.startsWith(prefix));
  return sessionCookies?.length === 1
    ? sessionCookies[0].slice(prefix.length)
    : undefined;
}
