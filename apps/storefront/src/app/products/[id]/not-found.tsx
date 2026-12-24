import Link from 'next/link'
import { en } from '../../../locales/en'
import '../../catalog.css'

export default function ProductNotFound() {
  return (
    <main className="catalog">
      <h1>{en.notFound}</h1>
      <Link href="/products">{en.back}</Link>
    </main>
  )
}
