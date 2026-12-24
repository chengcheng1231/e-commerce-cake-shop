// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import type {
  ProductDetailResponse,
  ProductListResponse,
} from '@cake-shop/shared'
import Products from './page'
import ProductPage, { generateMetadata } from './[id]/page'
import ProductNotFound from './[id]/not-found'
import CatalogError from './error'

const props = (id = '15') => ({ params: Promise.resolve({ id }) })
const origin = 'http://localhost:3000'
const fetchMock = vi.fn<typeof fetch>()
const category = { id: 1, slug: 'cakes', name: 'Cakes' }
const categories = [category, { id: 2, slug: 'boxes', name: 'Boxes' }]
const products: ProductListResponse = [
  {
    id: 15,
    name: 'Cherry Cake',
    description: 'Sponge',
    category,
    imageUrl: null,
    minPrice: 7000,
    maxPrice: 12000,
  },
  {
    id: 16,
    name: 'Sample Box',
    description: 'Mix',
    category: categories[1],
    imageUrl: null,
    minPrice: 4550,
    maxPrice: 4550,
  },
]
const detail: ProductDetailResponse = {
  id: 15,
  name: 'Cherry Cake',
  description: 'Sponge',
  category,
  images: [
    { id: 1, imageUrl: '/a.webp', sortOrder: 0 },
    { id: 2, imageUrl: '/b.webp', sortOrder: 1 },
  ],
  variants: [
    { id: 1, name: 'Small', price: 7000 },
    { id: 2, name: 'Large', price: 12000 },
  ],
  optionGroups: [
    {
      id: 1,
      name: 'Flavour',
      minSelections: 1,
      maxSelections: 1,
      values: [
        { id: 1, name: 'Berry', extraPrice: 50 },
        { id: 2, name: 'Vanilla', extraPrice: 0 },
      ],
    },
    {
      id: 2,
      name: 'Extras',
      minSelections: 0,
      maxSelections: 2,
      values: [
        { id: 3, name: 'Plaque', extraPrice: 500 },
        { id: 4, name: 'Card', extraPrice: 100 },
        { id: 5, name: 'Candle', extraPrice: 200 },
      ],
    },
  ],
}
beforeEach(() => {
  vi.stubEnv('API_PROXY_TARGET', origin + '/')
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
function list(data: ProductListResponse) {
  fetchMock
    .mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(Response.json(categories))
}

it('loads public products and filters by category with range and single prices', async () => {
  const user = userEvent.setup()
  list(products)
  render(await Products())
  expect(
    fetchMock.mock.calls.every(([, init]) => init?.cache === 'no-store'),
  ).toBe(true)
  expect(
    (await screen.findByRole('link', { name: /Cherry Cake/ })).getAttribute(
      'href',
    ),
  ).toBe('/products/15')
  expect(fetchMock.mock.calls.map(([path]) => path)).toEqual([
    origin + '/api/products',
    origin + '/api/categories',
  ])
  expect(screen.getByText('$70.00 – $120.00')).toBeTruthy()
  expect(screen.getByText('$45.50')).toBeTruthy()
  await user.selectOptions(screen.getByLabelText('Category'), 'Boxes')
  expect(screen.queryByText('Cherry Cake')).toBeNull()
  await user.selectOptions(screen.getByLabelText('Category'), 'All categories')
  expect(screen.getAllByRole('link')).toHaveLength(2)
})

it('shows empty results for a category without products', async () => {
  list(products.slice(0, 1))
  render(await Products())
  await userEvent
    .setup()
    .selectOptions(await screen.findByLabelText('Category'), 'Boxes')
  expect(screen.getByText('No products in this category.')).toBeTruthy()
})

it('retries a failed list and handles an empty catalogue', async () => {
  fetchMock
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockResolvedValueOnce(Response.json(categories))
  await expect(Products()).rejects.toThrow('500')
  const retry = vi.fn()
  const view = render(<CatalogError retry={retry} />)
  await userEvent.setup().click(screen.getByText('Try again'))
  expect(retry).toHaveBeenCalledOnce()
  list([])
  view.rerender(await Products())
  expect(await screen.findByText('No products are available yet.')).toBeTruthy()
})

it('switches photos, enforces required and maximum choices, and recalculates in cents', async () => {
  const user = userEvent.setup()
  fetchMock.mockResolvedValueOnce(Response.json(detail))
  render(await ProductPage(props()))
  await screen.findByText('Sponge')
  expect(fetchMock.mock.calls[0][0]).toBe(origin + '/api/products/15')
  await user.click(screen.getByRole('button', { name: 'Show photo 2' }))
  expect(screen.getByAltText('Cherry Cake').getAttribute('src')).toBe('/b.webp')
  fireEvent.error(screen.getByAltText('Cherry Cake'))
  expect(screen.getByText('Photo unavailable')).toBeTruthy()
  expect(screen.getByText('Subtotal (AUD) $70.00')).toBeTruthy()
  await user.click(screen.getByLabelText(/Large/))
  await user.click(screen.getByLabelText(/Berry/))
  await user.click(screen.getByLabelText(/Plaque/))
  expect(screen.getByText('Total (AUD) $125.50')).toBeTruthy()
  await user.click(screen.getByLabelText(/Card/))
  expect(screen.getByLabelText(/Candle/).hasAttribute('disabled')).toBe(true)
  await user.click(screen.getByLabelText(/Card/))
  await user.click(screen.getByLabelText(/Vanilla/))
  expect(screen.getByText('Total (AUD) $125.00')).toBeTruthy()
  expect(screen.getByLabelText(/Candle/).hasAttribute('disabled')).toBe(false)
})

it('does not display a zero total when there are no variants', async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({ ...detail, images: [], variants: [], optionGroups: [] }),
  )
  render(await ProductPage(props()))
  expect(await screen.findByText('Price unavailable')).toBeTruthy()
})

it('uses the not-found boundary for unpublished products', async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }))
  await expect(ProductPage(props())).rejects.toThrow(/404/)
  render(<ProductNotFound />)
  expect(screen.getByText('This product is no longer available.')).toBeTruthy()
  expect(screen.getByRole('link').getAttribute('href')).toBe('/products')
})

it('rejects invalid IDs before requesting data', async () => {
  for (const id of ['bad', '01', '-1', '1.5', '1e2', '2147483648']) {
    await expect(ProductPage(props(id))).rejects.toThrow(/404/)
  }
  await expect(generateMetadata(props('0'))).rejects.toThrow(/404/)
  expect(fetchMock).not.toHaveBeenCalled()
})

it('passes a backend outage to the error boundary instead of reporting a missing product', async () => {
  fetchMock.mockRejectedValueOnce(new Error('Offline'))
  await expect(ProductPage(props())).rejects.toThrow('Offline')
})

it('uses the published product for SEO and Open Graph metadata', async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({
      ...detail,
      images: [
        { id: 1, imageUrl: 'https://example.com/cover.webp', sortOrder: 0 },
      ],
    }),
  )
  expect(await generateMetadata(props())).toMatchObject({
    title: 'Cherry Cake | Cake Shop',
    description: 'Sponge',
    openGraph: {
      images: [{ url: 'https://example.com/cover.webp', alt: 'Cherry Cake' }],
    },
  })
})

it('supports metadata for products without images or a description', async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({ ...detail, description: '', images: [] }),
  )
  expect(await generateMetadata(props())).toMatchObject({
    description: 'Cherry Cake · Cakes',
    openGraph: { images: [] },
  })
})

it('requests the maximum valid product ID', async () => {
  fetchMock.mockResolvedValueOnce(Response.json(detail))
  await ProductPage(props('2147483647'))
  expect(fetchMock.mock.calls[0][0]).toBe(origin + '/api/products/2147483647')
})

it('reports missing server configuration before making requests', async () => {
  vi.stubEnv('API_PROXY_TARGET', '')
  await expect(ProductPage(props())).rejects.toThrow(
    'API_PROXY_TARGET is required for the storefront',
  )
  expect(fetchMock).not.toHaveBeenCalled()
})

it('keeps the HTTP status in the server error', async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }))
  await expect(ProductPage(props())).rejects.toThrow(
    'Catalogue request failed (503)',
  )
})
