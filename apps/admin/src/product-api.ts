import type {
  AdminProductDetailResponse,
  AdminProductListResponse,
  ApiErrorResponse,
  CreateProductRequest,
  UpdateProductRequest,
} from '@cake-shop/shared'
import { en } from './locales/en'

const endpoint = '/api/admin/products'

export class ProductApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function requestProduct(
  path: string,
  options: RequestInit,
): Promise<Response> {
  const response = await fetch(endpoint + path, {
    credentials: 'same-origin',
    ...options,
  })
  if (!response.ok) {
    const error: ApiErrorResponse | undefined = await response
      .json()
      .catch(() => undefined)
    const message = error?.message
    throw new ProductApiError(
      response.status,
      (Array.isArray(message) ? message.join(', ') : message) ||
        en.products.requestFailed(response.status),
    )
  }
  return response
}

export async function listProducts(
  signal?: AbortSignal,
): Promise<AdminProductListResponse> {
  return (await requestProduct('', { signal })).json()
}

export async function getProduct(
  id: number,
  signal?: AbortSignal,
): Promise<AdminProductDetailResponse> {
  return (await requestProduct('/' + id, { signal })).json()
}

async function writeProduct(
  method: 'POST' | 'PATCH',
  path: string,
  body: CreateProductRequest | UpdateProductRequest,
): Promise<AdminProductDetailResponse> {
  return (
    await requestProduct(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  ).json()
}

export function createProduct(body: CreateProductRequest) {
  return writeProduct('POST', '', body)
}

export function updateProduct(id: number, body: UpdateProductRequest) {
  return writeProduct('PATCH', '/' + id, body)
}

export async function deleteProduct(id: number): Promise<void> {
  await requestProduct('/' + id, { method: 'DELETE' })
}
