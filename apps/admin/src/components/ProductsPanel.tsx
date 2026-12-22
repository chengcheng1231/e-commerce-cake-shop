import { useCallback, useEffect, useState } from 'react'
import type {
  AdminProductDetail,
  AdminProductListItem,
  Category,
} from '@cake-shop/shared'
import { CategoryApiError, listCategories } from '../category-api'
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  ProductApiError,
  updateProduct,
} from '../product-api'
import { en } from '../locales/en'
import { ProductForm } from './ProductForm'
import './ProductsPanel.css'

const text = en.products
const currency = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
})

function priceRange({ minPrice, maxPrice }: AdminProductListItem) {
  if (minPrice === null) return text.noPrice
  const low = currency.format(minPrice / 100)
  return maxPrice === null || maxPrice === minPrice
    ? low
    : [low, currency.format(maxPrice / 100)].join(' – ')
}

export function ProductsPanel({
  onSessionExpired,
}: {
  onSessionExpired: () => void
}) {
  const [items, setItems] = useState<AdminProductListItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [editor, setEditor] = useState<{
    product: AdminProductDetail | null
  } | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(0)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [ready, setReady] = useState(false)
  const busy = loading || pending

  const report = useCallback(
    (cause: unknown, fallback: string) => {
      if (
        cause instanceof ProductApiError ||
        cause instanceof CategoryApiError
      ) {
        if (cause.status === 401) {
          onSessionExpired()
          return
        }
        setError(cause.message)
      } else setError(fallback)
    },
    [onSessionExpired],
  )

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const [products, groups] = await Promise.all([
          listProducts(signal),
          listCategories(signal),
        ])
        if (signal?.aborted) return
        setItems(products)
        setCategories(groups)
        setCategory((previous) =>
          groups.some((c) => c.id === previous) ? previous : 0,
        )
        setReady(true)
      } catch (cause) {
        if (!signal?.aborted) {
          setReady(false)
          report(cause, text.loadFailed)
        }
      } finally {
        if (!signal?.aborted) setLoading(false)
      }
    },
    [report],
  )

  useEffect(() => {
    const controller = new AbortController()
    async function loadInitialProducts() {
      await load(controller.signal)
    }
    void loadInitialProducts()
    return () => controller.abort()
  }, [load])

  function clearFilters() {
    setQuery('')
    setCategory(0)
  }
  const visible = items.filter(
    (p) =>
      (!category || p.category.id === category) &&
      p.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  async function edit(id: number) {
    setPending(true)
    setError('')
    setNotice('')
    try {
      setEditor({ product: await getProduct(id) })
    } catch (cause) {
      report(cause, text.loadFailed)
    } finally {
      setPending(false)
    }
  }

  async function mutate(action: () => Promise<unknown>, deleting = false) {
    if (busy) return
    setPending(true)
    setNotice('')
    setError('')
    try {
      await action()
      if (editor) clearFilters()
      setEditor(null)
      setNotice(deleting ? text.deleted : text.saved)
      setLoading(true)
      await load()
    } catch (cause) {
      report(cause, deleting ? text.deleteFailed : text.saveFailed)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="products-panel" aria-busy={busy}>
      <header>
        <h2>{editor ? (editor.product ? text.edit : text.add) : text.title}</h2>
        {!editor && (
          <div className="product-actions">
            <button
              disabled={busy}
              onClick={() => {
                setLoading(true)
                setError('')
                setNotice('')
                void load()
              }}
            >
              {text.refresh}
            </button>
            <button
              className="primary"
              disabled={busy || !ready || !categories.length}
              onClick={() => {
                setNotice('')
                setError('')
                setEditor({ product: null })
              }}
            >
              {text.add}
            </button>
          </div>
        )}
      </header>
      {notice && <p role="status">{notice}</p>}
      {loading && <p role="status">{text.loading}</p>}
      {editor ? (
        <ProductForm
          initial={editor.product}
          categories={categories}
          pending={pending}
          apiError={error}
          onCreate={(body) => void mutate(() => createProduct(body))}
          onUpdate={(id, body) => void mutate(() => updateProduct(id, body))}
          onCancel={() => {
            setEditor(null)
            setError('')
          }}
        />
      ) : (
        <>
          {error && <p role="alert">{error}</p>}
          {ready && !loading && (
            <>
              {!categories.length && <p>{text.noCategories}</p>}
              <div className="product-filters">
                <input
                  type="search"
                  aria-label={text.search}
                  placeholder={text.search}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <select
                  aria-label={text.category}
                  value={category}
                  onChange={(e) => setCategory(Number(e.target.value))}
                >
                  <option value={0}>{text.all}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              {!visible.length && (
                <p>
                  {items.length ? text.noResults : text.empty}{' '}
                  {items.length > 0 && (
                    <button onClick={clearFilters}>{text.clear}</button>
                  )}
                </p>
              )}
              {visible.map((item) => (
                <article
                  key={item.id}
                  aria-label={item.name}
                  className="product-row"
                >
                  <div className="product-summary">
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt="" loading="lazy" />
                    )}
                    <div>
                      <h3>{item.name}</h3>
                      <small>{item.category.name}</small>
                    </div>
                  </div>
                  <span>{priceRange(item)}</span>
                  <span className={item.isActive ? 'live' : 'draft'}>
                    {item.isActive ? text.active : text.draft}
                  </span>
                  <div className="product-actions">
                    <button disabled={busy} onClick={() => void edit(item.id)}>
                      {text.editAction}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        void mutate(() =>
                          updateProduct(item.id, { isActive: !item.isActive }),
                        )
                      }
                    >
                      {item.isActive ? text.unpublish : text.publish}
                    </button>
                    <button
                      disabled={busy}
                      className="danger"
                      onClick={() => {
                        if (window.confirm(text.confirm(item.name)))
                          void mutate(() => deleteProduct(item.id), true)
                      }}
                    >
                      {text.delete}
                    </button>
                  </div>
                </article>
              ))}
            </>
          )}
        </>
      )}
    </section>
  )
}
