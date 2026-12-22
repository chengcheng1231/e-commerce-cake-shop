import type { AdminUser } from '@cake-shop/shared'
import { useState } from 'react'
import { ProductsPanel } from '../components/ProductsPanel'
import { CategoriesPanel } from '../components/CategoriesPanel'
import { en } from '../locales/en'
import './DashboardPage.css'

interface DashboardPageProps {
  admin: AdminUser
  pending: boolean
  error: string
  onLogout: () => void
  onSessionExpired: () => void
}

export function DashboardPage({
  admin,
  pending,
  error,
  onLogout,
  onSessionExpired,
}: DashboardPageProps) {
  const [section, setSection] = useState<
    'dashboard' | 'categories' | 'products'
  >('dashboard')

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <nav aria-label={en.app.navigation}>
          <button
            type="button"
            aria-pressed={section === 'dashboard'}
            onClick={() => setSection('dashboard')}
          >
            {en.app.dashboard}
          </button>
          <button
            type="button"
            aria-pressed={section === 'categories'}
            onClick={() => setSection('categories')}
          >
            {en.app.categories}
          </button>
          <button
            type="button"
            aria-pressed={section === 'products'}
            onClick={() => setSection('products')}
          >
            {en.products.title}
          </button>
        </nav>
        <div className="dashboard-account">
          <p>{admin.name}</p>
          <p className="dashboard-email">{admin.email}</p>
          <button type="button" onClick={onLogout} disabled={pending}>
            {pending ? en.auth.signingOut : en.auth.signOut}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      </aside>
      <div className="dashboard-content">
        {section === 'dashboard' ? (
          <section>
            <h2>{en.app.dashboard}</h2>
            <p role="status">{en.auth.signedInAs(admin.name, admin.email)}</p>
          </section>
        ) : section === 'categories' ? (
          <CategoriesPanel onSessionExpired={onSessionExpired} />
        ) : (
          <ProductsPanel onSessionExpired={onSessionExpired} />
        )}
      </div>
    </div>
  )
}
