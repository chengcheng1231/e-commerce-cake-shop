import type {
  ApiErrorResponse,
  CategoryListResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '@cake-shop/shared'
import { en } from './locales/en'

const endpoint = '/api/admin/categories'

export class CategoryApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function requestCategory(
  path = '',
  options: RequestInit = {},
): Promise<Response> {
  const response = await fetch(`${endpoint}${path}`, {
    credentials: 'same-origin',
    ...options,
  })
  if (!response.ok) {
    const error: ApiErrorResponse | undefined = await response
      .json()
      .catch(() => undefined)
    const message = error?.message
    throw new CategoryApiError(
      response.status,
      Array.isArray(message)
        ? message.join(', ')
        : message || en.categories.requestFailed(response.status),
    )
  }
  return response
}

export async function listCategories(
  signal?: AbortSignal,
): Promise<CategoryListResponse> {
  return (await requestCategory('', { signal })).json()
}

export async function createCategory(
  body: CreateCategoryRequest,
): Promise<CategoryResponse> {
  return (
    await requestCategory('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  ).json()
}

export async function updateCategory(
  id: number,
  body: UpdateCategoryRequest,
): Promise<CategoryResponse> {
  return (
    await requestCategory(`/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  ).json()
}

export async function deleteCategory(id: number): Promise<void> {
  await requestCategory(`/${id}`, { method: 'DELETE' })
}
