import { en } from '../../locales/en'
import '../catalog.css'

export default function Loading() {
  return (
    <main className="catalog">
      <p role="status">{en.loading}</p>
    </main>
  )
}
