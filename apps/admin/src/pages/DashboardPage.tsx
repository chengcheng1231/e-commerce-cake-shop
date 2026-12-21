import type { AdminUser } from '@cake-shop/shared'
import { en } from '../locales/en'

interface DashboardPageProps {
  admin: AdminUser
  pending: boolean
  error: string
  onLogout: () => void
}

export function DashboardPage({ admin, pending, error, onLogout }: DashboardPageProps) {
  return (
    <section>
      <h2>{en.app.dashboard}</h2>
      <p role="status">{en.auth.signedInAs(admin.name, admin.email)}</p>
      <button type="button" onClick={onLogout} disabled={pending}>
        {pending ? en.auth.signingOut : en.auth.signOut}
      </button>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
