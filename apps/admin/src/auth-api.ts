import type {
  ApiErrorResponse,
  GoogleLoginRequest,
  LoginResponse,
  MeResponse,
} from '@cake-shop/shared'
import { en } from './locales/en'

export async function loginWithGoogle(
  body: GoogleLoginRequest,
): Promise<LoginResponse> {
  const response = await fetch('/api/admin/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const error: ApiErrorResponse | undefined = await response
      .json()
      .catch(() => undefined)
    const message = error?.message
    throw new Error(
      Array.isArray(message)
        ? message.join(', ')
        : message || en.auth.signInFailedWithStatus(response.status),
    )
  }

  return response.json()
}

export async function getCurrentAdmin(signal?: AbortSignal): Promise<MeResponse | null> {
  const response = await fetch('/api/admin/auth/me', {
    credentials: 'same-origin',
    signal,
  })

  if (response.status === 401) return null
  if (!response.ok) throw new Error(en.auth.sessionCheckFailed)

  return response.json()
}

export async function logout(): Promise<void> {
  const response = await fetch('/api/admin/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
  })

  if (!response.ok) throw new Error(en.auth.signOutFailed)
}
