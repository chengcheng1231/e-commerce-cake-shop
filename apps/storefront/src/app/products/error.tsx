'use client'

import { en } from '../../locales/en'
import '../catalog.css'

export default function CatalogError({ retry }: { retry: () => void }) {
  return (
    <main className="catalog">
      <p role="alert">{en.failed}</p>
      <button onClick={retry}>{en.retry}</button>
    </main>
  )
}
