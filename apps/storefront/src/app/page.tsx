'use client'

import { useEffect, useState } from 'react'
import type { CategoryListResponse } from '@cake-shop/shared'
import { en } from '../locales/en'

async function fetchCategories(
  signal: AbortSignal,
): Promise<CategoryListResponse> {
  const response = await fetch('/api/categories', { signal, cache: 'no-store' })
  if (!response.ok) throw new Error(en.categories.loadFailed)
  return response.json()
}

export default function Home() {
  const [categories, setCategories] = useState<CategoryListResponse>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchCategories(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) setCategories(list)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setLoading(true)
    setError(false)
    setAttempt((value) => value + 1)
  }

  return (
    <main>
      <header>
        <h1>{en.title}</h1>
      </header>
      <section aria-labelledby="categories-heading">
        <h2 id="categories-heading">{en.categories.heading}</h2>
        {loading ? (
          <p role="status">{en.categories.loading}</p>
        ) : error ? (
          <div role="alert">
            <p>{en.categories.loadFailed}</p>
            <button type="button" onClick={retry}>
              {en.categories.retry}
            </button>
          </div>
        ) : categories.length === 0 ? (
          <p>{en.categories.empty}</p>
        ) : (
          <ul>
            {categories.map((category) => (
              <li key={category.id}>{category.name}</li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
