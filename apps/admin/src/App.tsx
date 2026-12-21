import { useCallback, useEffect, useRef, useState } from 'react'
import type { AdminUser, GoogleLoginRequest } from '@cake-shop/shared'
import { getCurrentAdmin, loginWithGoogle, logout } from './auth-api'
import { GoogleSignIn } from './components/GoogleSignIn'
import { en } from './locales/en'

function App() {
  const [admin, setAdmin] = useState<AdminUser | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const signingIn = useRef(false)

  useEffect(() => {
    const controller = new AbortController()

    getCurrentAdmin(controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) setAdmin(user)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(en.auth.sessionCheckFailed)
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingSession(false)
      })

    return () => controller.abort()
  }, [])

  const handleLoginSuccess = useCallback(async (response: GoogleLoginRequest) => {
    if (signingIn.current) return
    signingIn.current = true
    setPending(true)
    setError('')

    try {
      const user = await loginWithGoogle(response)
      setAdmin(user)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : en.auth.signInFailed)
    } finally {
      signingIn.current = false
      setPending(false)
    }
  }, [])

  const handleLogout = async () => {
    setPending(true)
    setError('')

    try {
      await logout()
      setAdmin(null)
    } catch {
      setError(en.auth.signOutFailed)
    } finally {
      setPending(false)
    }
  }

  return (
    <main>
      <h1>{en.app.title}</h1>
      {checkingSession && <p role="status">{en.auth.checkingSession}</p>}
      {!checkingSession && !admin && (
        <section>
          <h2>{en.auth.signIn}</h2>
          <GoogleSignIn onSuccess={handleLoginSuccess} onError={setError} />
          {pending && <p role="status">{en.auth.signingIn}</p>}
          {error && <p role="alert">{error}</p>}
        </section>
      )}
      {admin && (
        <section>
          <p role="status">{en.auth.signedInAs(admin.name, admin.email)}</p>
          <button type="button" onClick={handleLogout} disabled={pending}>
            {pending ? en.auth.signingOut : en.auth.signOut}
          </button>
          {error && <p role="alert">{error}</p>}
        </section>
      )}
    </main>
  )
}

export default App
