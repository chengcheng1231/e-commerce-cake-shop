import type { GoogleLoginRequest } from '@cake-shop/shared'
import { GoogleSignIn } from '../components/GoogleSignIn'
import { en } from '../locales/en'

interface LoginPageProps {
  pending: boolean
  error: string
  onLogin: (response: GoogleLoginRequest) => void
  onError: (message: string) => void
}

export function LoginPage({ pending, error, onLogin, onError }: LoginPageProps) {
  return (
    <section>
      <h2>{en.auth.signIn}</h2>
      <GoogleSignIn onSuccess={onLogin} onError={onError} />
      {pending && <p role="status">{en.auth.signingIn}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
