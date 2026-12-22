// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ProductsPanel } from './ProductsPanel'
import { category, other, item, product } from './productFixtures.test-data'

const api = '/api/admin/products'
const fetchMock = vi.fn<typeof fetch>()
const expired = vi.fn()
function requestBody(index: number): unknown {
  const body = fetchMock.mock.calls[index][1]?.body
  if (typeof body !== 'string') throw new Error('Expected a JSON request body')
  return JSON.parse(body)
}
const button = (name: string) => screen.getByRole('button', { name })
const row = (name: string) => within(screen.getByRole('article', { name }))
const list = (items = [item]) =>
  fetchMock
    .mockResolvedValueOnce(Response.json(items))
    .mockResolvedValueOnce(Response.json([category, other]))
const panel = () => render(<ProductsPanel onSessionExpired={expired} />)
beforeEach(() => {
  fetchMock.mockReset()
  expired.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function openEditor() {
  const user = userEvent.setup()
  list().mockResolvedValueOnce(Response.json(product))
  panel()
  await user.click(await screen.findByText('Edit'))
  await screen.findByDisplayValue(product.name)
  expect(fetchMock).toHaveBeenCalledWith(
    api + '/15',
    expect.objectContaining({ credentials: 'same-origin' }),
  )
  return user
}

it('creates a draft with AUD prices and reloads the list from the server', async () => {
  const user = userEvent.setup()
  list([]).mockResolvedValueOnce(
    Response.json({ ...product, id: 22 }, { status: 201 }),
  )
  list([
    {
      ...item,
      id: 22,
      name: 'Lemon Cake',
      isActive: false,
      minPrice: 7550,
      maxPrice: 7550,
    },
  ])
  panel()
  await screen.findByText('No products yet.')
  await user.click(button('Add product'))
  await user.type(screen.getByLabelText('Product name'), 'Lemon Cake')
  await user.selectOptions(screen.getByLabelText('Category'), 'Cakes')
  await user.click(button('Add size'))
  await user.type(screen.getByLabelText('Size or pack'), 'Small')
  const price = screen.getByLabelText('Price (AUD)')
  await user.clear(price)
  await user.type(price, '75.50')
  await user.click(button('Add group'))
  await user.type(screen.getByLabelText('Group name'), 'Extras')
  await user.click(button('Add option'))
  await user.type(screen.getByLabelText('Option'), 'Candle')
  await user.click(button('Save changes'))
  await screen.findByText('Lemon Cake')
  expect(row('Lemon Cake').getByText('$75.50')).toBeTruthy()
  expect(fetchMock.mock.calls[2][0]).toBe(api)
  expect(fetchMock.mock.calls[2][1]).toMatchObject({
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
  })
  expect(requestBody(2)).toEqual({
    name: 'Lemon Cake',
    categoryId: 5,
    isActive: false,
    description: '',
    images: [],
    variants: [{ name: 'Small', price: 7550 }],
    optionGroups: [
      {
        name: 'Extras',
        minSelections: 0,
        maxSelections: 1,
        values: [{ name: 'Candle', extraPrice: 0 }],
      },
    ],
  })
})

it('validates names and option limits and discards cancelled edits', async () => {
  const user = await openEditor()
  const name = screen.getByLabelText('Product name')
  await user.clear(name)
  await user.type(name, '   ')
  await user.click(button('Save changes'))
  expect(screen.getByRole('alert')).toBeTruthy()
  await user.clear(name)
  await user.type(name, 'Test')
  const min = screen.getByLabelText('Minimum choices')
  await user.clear(min)
  await user.type(min, '2')
  await user.click(button('Save changes'))
  expect(screen.getByRole('alert')).toBeTruthy()
  await user.click(button('Cancel'))
  expect(row(product.name).getByText('Published')).toBeTruthy()
  expect(fetchMock).toHaveBeenCalledTimes(3)
})

it('retains the form on errors and retries only the changed field', async () => {
  const user = await openEditor()
  fetchMock
    .mockResolvedValueOnce(
      Response.json({ message: ['Invalid name'] }, { status: 400 }),
    )
    .mockResolvedValueOnce(Response.json(product))
  list([{ ...item, name: 'Updated' }])
  await user.clear(screen.getByLabelText('Product name'))
  await user.type(screen.getByLabelText('Product name'), 'Updated')
  await user.click(button('Save changes'))
  expect((await screen.findByRole('alert')).textContent).toBe('Invalid name')
  expect(screen.getByDisplayValue('Updated')).toBeTruthy()
  await user.click(button('Save changes'))
  await screen.findByText('Updated')
  expect(fetchMock).toHaveBeenCalledWith(
    api + '/15',
    expect.objectContaining({
      method: 'PATCH',
      body: JSON.stringify({ name: 'Updated' }),
    }),
  )
})

it('preserves nested IDs and submits only retained image IDs and order', async () => {
  const user = await openEditor()
  fetchMock.mockResolvedValueOnce(Response.json(product))
  list()
  await user.click(screen.getAllByText('Move earlier')[1])
  expect(screen.getAllByRole('img')[0].getAttribute('src')).toBe(
    product.images[1].imageUrl,
  )
  await user.click(screen.getAllByText('Remove')[1])
  await user.type(screen.getByLabelText('Size or pack'), ' size')
  await user.type(screen.getByLabelText('Option'), ' extra')
  await user.click(button('Save changes'))
  await screen.findByText('Product saved.')
  expect(requestBody(3)).toEqual({
    images: [{ id: 9, sortOrder: 0 }],
    variants: [{ id: 10, name: 'Small size', price: 7000 }],
    optionGroups: [
      {
        ...product.optionGroups[0],
        values: [{ id: 12, name: 'Plaque extra', extraPrice: 500 }],
      },
    ],
  })
})

it('publishes with a minimal patch and refreshes the status', async () => {
  const user = userEvent.setup()
  list([{ ...item, isActive: false }]).mockResolvedValueOnce(
    Response.json(product),
  )
  list()
  panel()
  await user.click(await screen.findByText('Publish'))
  await screen.findByText('Published')
  expect(fetchMock).toHaveBeenCalledWith(
    api + '/15',
    expect.objectContaining({ method: 'PATCH', body: '{"isActive":true}' }),
  )
})

it('filters, asks for confirmation and handles a 204 delete', async () => {
  const user = userEvent.setup()
  vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
  const second = { ...item, id: 16, name: 'Cupcakes', category: other }
  list([item, second]).mockResolvedValueOnce(
    new Response(null, { status: 204 }),
  )
  list([second])
  panel()
  await screen.findByText('Chocolate Cake')
  await user.selectOptions(screen.getByLabelText('Category'), 'Cakes')
  await user.type(screen.getByRole('searchbox'), 'cake')
  expect(screen.getAllByRole('article')).toHaveLength(1)
  await user.click(button('Delete'))
  expect(fetchMock).toHaveBeenCalledTimes(2)
  await user.click(button('Delete'))
  await screen.findByText('No matching products.')
  expect(fetchMock).toHaveBeenCalledWith(
    api + '/15',
    expect.objectContaining({ method: 'DELETE' }),
  )
  await user.click(button('Clear filters'))
  expect(row('Cupcakes')).toBeTruthy()
})

it('supports retrying a failed load', async () => {
  const user = userEvent.setup()
  fetchMock
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(Response.json([]))
  list()
  panel()
  await screen.findByRole('alert')
  await user.click(button('Refresh'))
  await screen.findByText(item.name)
})

it.each([0, 1])(
  'expires the session when list request %i returns 401',
  async (index) => {
    for (let i = 0; i < 2; i++)
      fetchMock.mockResolvedValueOnce(
        i === index ? new Response(null, { status: 401 }) : Response.json([]),
      )
    panel()
    await waitFor(() => expect(expired).toHaveBeenCalledOnce())
  },
)

it('previews local files without sending them to the server', async () => {
  const user = await openEditor()
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => 'blob:preview'),
    revokeObjectURL: vi.fn(),
  })
  await user.click(screen.getByText('Preview new photos'))
  await user.upload(
    screen.getByLabelText('Choose preview files'),
    new File(['image'], 'local.png', { type: 'image/png' }),
  )
  expect(screen.getByAltText('local.png')).toBeTruthy()
  await user.click(button('Save changes'))
  expect(screen.getByRole('alert').textContent).toBe('No changes to save.')
  expect(fetchMock).toHaveBeenCalledTimes(3)
})
