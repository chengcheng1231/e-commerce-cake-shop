import { idParamSchema } from '@cake-shop/shared/schemas/common'
import { ERROR_MESSAGES } from './messages/errors'
import type {
  CategoryListResponse,
  ProductListResponse,
  ProductDetailResponse,
} from '@cake-shop/shared'

// Server Components call NestJS directly. Never derive this origin from browser headers.
function request(path: string) {
  const base = process.env.API_PROXY_TARGET?.trim().replace(/\/+$/, '')
  if (!base) throw new Error(ERROR_MESSAGES.catalog.missingApiTarget)
  return fetch(base + path, { cache: 'no-store' })
}

async function read<T>(response: Response): Promise<T> {
  if (!response.ok)
    throw new Error(ERROR_MESSAGES.catalog.requestFailed(response.status))
  return response.json()
}

export async function loadCatalog() {
  const [products, categories] = await Promise.all([
    request('/api/products').then(read<ProductListResponse>),
    request('/api/categories').then(read<CategoryListResponse>),
  ])
  return { products, categories }
}

export async function loadProduct(id: string) {
  const result = idParamSchema.safeParse(id)
  if (!result.success) return null
  const response = await request('/api/products/' + result.data)
  if (response.status === 404) return null
  return read<ProductDetailResponse>(response)
}
