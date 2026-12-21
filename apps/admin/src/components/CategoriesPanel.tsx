import { CATEGORY_NAME_MAX_LENGTH, CATEGORY_SLUG_MAX_LENGTH } from '@cake-shop/shared/constants/category'
import { useCallback, useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import type { Category, CreateCategoryRequest } from '@cake-shop/shared'
import {
  CategoryApiError,
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../category-api'
import { en } from '../locales/en'
import './CategoriesPanel.css'

interface CategoriesPanelProps {
  onSessionExpired: () => void
}

const emptyForm: CreateCategoryRequest = { name: '', slug: '' }

export function CategoriesPanel({ onSessionExpired }: CategoriesPanelProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const text = en.categories

  const reportError = useCallback(
    (cause: unknown, fallback: string) => {
      if (cause instanceof CategoryApiError && cause.status === 401) {
        onSessionExpired()
        return
      }
      setError(cause instanceof CategoryApiError ? cause.message : fallback)
    },
    [onSessionExpired],
  )

  const refresh = useCallback(
    (signal?: AbortSignal) =>
      listCategories(signal)
        .then((list) => {
          if (!signal?.aborted) setCategories(list)
        })
        .catch((cause: unknown) => {
          if (!signal?.aborted) reportError(cause, en.categories.loadFailed)
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false)
        }),
    [reportError],
  )

  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [refresh])

  function reload() {
    setLoading(true)
    setError('')
    void refresh()
  }

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
  }

  function edit(category: Category) {
    setEditingId(category.id)
    setForm({ name: category.name, slug: category.slug })
    setError('')
    setNotice('')
  }

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      if (editingId === null) {
        await createCategory(form)
        setNotice(text.created)
      } else {
        await updateCategory(editingId, form)
        setNotice(text.updated)
      }
      resetForm()
      setLoading(true)
      await refresh()
    } catch (cause) {
      reportError(cause, text.saveFailed)
    } finally {
      setPending(false)
    }
  }

  async function remove(category: Category) {
    if (pending || !window.confirm(text.confirmDelete(category.name))) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      await deleteCategory(category.id)
      if (editingId === category.id) resetForm()
      setNotice(text.deleted)
      setLoading(true)
      await refresh()
    } catch (cause) {
      reportError(cause, text.deleteFailed)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="categories-panel">
      <h2>{text.title}</h2>
      <form onSubmit={save} className="category-form">
        <h3>{editingId === null ? text.create : text.edit}</h3>
        <label>
          {text.name}
          <input
            required
            maxLength={CATEGORY_NAME_MAX_LENGTH}
            value={form.name}
            disabled={pending}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </label>
        <label>
          {text.slug}
          <input
            required
            maxLength={CATEGORY_SLUG_MAX_LENGTH}
            value={form.slug}
            disabled={pending}
            onChange={(event) => setForm({ ...form, slug: event.target.value })}
          />
        </label>
        <p className="category-hint">{text.slugHint}</p>
        <div className="category-actions">
          <button type="submit" disabled={pending || loading}>
            {pending ? text.saving : text.save}
          </button>
          {editingId !== null && (
            <button type="button" disabled={pending} onClick={resetForm}>
              {text.cancel}
            </button>
          )}
        </div>
      </form>
      {error && (
        <p role="alert" className="category-error">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      <div className="category-list-heading">
        <h3>{text.title}</h3>
        <button type="button" onClick={reload} disabled={loading || pending}>
          {text.refresh}
        </button>
      </div>
      {loading ? (
        <p role="status">{text.loading}</p>
      ) : categories.length === 0 ? (
        !error && <p>{text.empty}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">{text.name}</th>
              <th scope="col">{text.slug}</th>
              <th scope="col">{text.actions}</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category.id}>
                <td>{category.name}</td>
                <td>{category.slug}</td>
                <td>
                  <div className="category-actions">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => edit(category)}
                    >
                      {text.edit}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => void remove(category)}
                    >
                      {text.delete}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
