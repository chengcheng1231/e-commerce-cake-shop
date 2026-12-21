import type { GoogleLoginRequest } from '@cake-shop/shared'
import { en } from './locales/en'

interface GoogleIdentity {
  initialize(config: {
    client_id: string
    callback: (response: GoogleLoginRequest) => void
  }): void
  renderButton(
    element: HTMLElement,
    options: { theme: 'outline'; size: 'large' },
  ): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } }
  }
}

let googleIdentity: Promise<GoogleIdentity> | undefined

export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (window.google?.accounts.id) {
    return Promise.resolve(window.google.accounts.id)
  }

  googleIdentity ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => {
      const identity = window.google?.accounts.id
      if (identity) {
        resolve(identity)
      } else {
        reject(new Error(en.auth.googleUnavailable))
      }
    }
    script.onerror = () => reject(new Error(en.auth.googleLoadFailed))
    document.head.appendChild(script)
  })

  return googleIdentity
}
