import { useCallback, useEffect, useRef, useState } from 'react'
import type { AdminUser, GoogleLoginRequest } from '@cake-shop/shared'
import { getCurrentAdmin, loginWithGoogle, logout } from './auth-api'
import { Navigate, Route, Routes } from 'react-router'
import { ProtectedRoute } from './components/ProtectedRoute'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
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

  const handleLoginSuccess = useCallback(
    async (response: GoogleLoginRequest) => {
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
    },
    [],
  )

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

  const handleSessionExpired = useCallback(() => {
    setAdmin(null)
    setError(en.auth.sessionExpired)
  }, [])

  return (
    <main>
      <h1>{en.app.title}</h1>
      {checkingSession && <p role="status">{en.auth.checkingSession}</p>}
      {!checkingSession && (
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route
            path="/login"
            element={
              admin ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <LoginPage
                  pending={pending}
                  error={error}
                  onLogin={handleLoginSuccess}
                  onError={setError}
                />
              )
            }
          />
          <Route element={<ProtectedRoute admin={admin} />}>
            <Route
              path="/dashboard"
              element={
                admin && (
                  <DashboardPage
                    admin={admin}
                    pending={pending}
                    error={error}
                    onLogout={handleLogout}
                    onSessionExpired={handleSessionExpired}
                  />
                )
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      )}
    </main>
  )
}

export default App
