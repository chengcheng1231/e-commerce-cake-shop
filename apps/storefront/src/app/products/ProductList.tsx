'use client'

import Link from 'next/link'
import { useState } from 'react'
import type {
  CategoryListResponse,
  ProductListResponse,
} from '@cake-shop/shared'
import { en } from '../../locales/en'
import { Photo, range } from './catalog'

export function ProductList({
  products,
  categories,
}: {
  products: ProductListResponse
  categories: CategoryListResponse
}) {
  const [category, setCategory] = useState('')
  const visible = products.filter(
    (p) => !category || String(p.category.id) === category,
  )
  return (
    <>
      <label>
        {en.category}{' '}
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{en.all}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {!visible.length && (
        <p role="status">{products.length ? en.noMatches : en.empty}</p>
      )}
      <div className="product-list">
        {visible.map((p) => (
          <Link key={p.id} href={`/products/${p.id}`}>
            <Photo src={p.imageUrl} alt="" />
            <small>{p.category.name}</small>
            <h2>{p.name}</h2>
            <span>{range(p.minPrice, p.maxPrice)}</span>
          </Link>
        ))}
      </div>
    </>
  )
}
