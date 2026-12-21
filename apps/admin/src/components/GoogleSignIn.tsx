import { useEffect, useRef } from 'react'
import type { GoogleLoginRequest } from '@cake-shop/shared'
import { loadGoogleIdentity } from '../google-sign-in'
import { en } from '../locales/en'

interface GoogleSignInProps {
  onSuccess: (response: GoogleLoginRequest) => void
  onError: (message: string) => void
}

export function GoogleSignIn({ onSuccess, onError }: GoogleSignInProps) {
  const buttonRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    const button = buttonRef.current
    let active = true

    if (!clientId || !button) {
      onError(en.auth.googleNotConfigured)
      return
    }

    loadGoogleIdentity()
      .then((identity) => {
        if (!active) return

        identity.initialize({
          client_id: clientId,
          callback: (response) => {
            if (active) onSuccess(response)
          },
        })
        identity.renderButton(button, { theme: 'outline', size: 'large' })
      })
      .catch((cause: unknown) => {
        if (active) {
          onError(cause instanceof Error ? cause.message : en.auth.googleLoadFailed)
        }
      })

    return () => {
      active = false
      button.replaceChildren()
    }
  }, [onSuccess, onError])

  return <div ref={buttonRef} />
}
