// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CategoriesPanel } from './CategoriesPanel'

const category = { id: 1, name: 'Cakes', slug: 'cakes' }
const endpoint = '/api/admin/categories'
const fetchMock = vi.fn<typeof fetch>()

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('CategoriesPanel', () => {
  it('creates a category and reloads the list', async () => {
    const created = { id: 2, name: 'Wedding Cakes', slug: 'wedding-cakes' }
    fetchMock
      .mockResolvedValueOnce(json([category]))
      .mockResolvedValueOnce(json(created, 201))
      .mockResolvedValueOnce(json([category, created]))
    const user = userEvent.setup()
    render(<CategoriesPanel onSessionExpired={vi.fn()} />)
    await screen.findByRole('cell', { name: category.name })
    await user.type(screen.getByLabelText('Name'), created.name)
    await user.type(screen.getByLabelText('Slug'), created.slug)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByRole('cell', { name: created.name })
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      endpoint,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: created.name, slug: created.slug }),
      }),
    )
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('edits a category and reloads the list', async () => {
    const updated = { ...category, name: 'Celebration Cakes' }
    fetchMock
      .mockResolvedValueOnce(json([category]))
      .mockResolvedValueOnce(json(updated))
      .mockResolvedValueOnce(json([updated]))
    const user = userEvent.setup()
    render(<CategoriesPanel onSessionExpired={vi.fn()} />)
    await screen.findByRole('cell', { name: category.name })
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), updated.name)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByRole('cell', { name: updated.name })
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${endpoint}/${category.id}`,
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ name: updated.name, slug: category.slug }),
      }),
    )
  })

  it('deletes a category only after confirmation and reloads the list', async () => {
    const confirm = vi
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true)
    fetchMock
      .mockResolvedValueOnce(json([category]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json([]))
    const user = userEvent.setup()
    render(<CategoriesPanel onSessionExpired={vi.fn()} />)
    const row = await screen.findByRole('row', { name: /Cakes/ })
    const button = within(row).getByRole('button', { name: 'Delete' })
    await user.click(button)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await user.click(button)
    await screen.findByText('No categories yet.')
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${endpoint}/${category.id}`,
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('shows the backend error and retains the form when saving fails', async () => {
    fetchMock
      .mockResolvedValueOnce(json([category]))
      .mockResolvedValueOnce(
        json({ statusCode: 409, message: 'Category slug already exists' }, 409),
      )
    const user = userEvent.setup()
    render(<CategoriesPanel onSessionExpired={vi.fn()} />)
    await screen.findByRole('cell', { name: category.name })
    await user.type(screen.getByLabelText('Name'), 'Duplicate')
    await user.type(screen.getByLabelText('Slug'), category.slug)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Category slug already exists',
    )
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe(
      'Duplicate',
    )
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('returns to login on an expired session', async () => {
    fetchMock.mockResolvedValueOnce(
      json({ statusCode: 401, message: 'Invalid or expired session' }, 401),
    )
    const onSessionExpired = vi.fn()
    render(<CategoriesPanel onSessionExpired={onSessionExpired} />)
    await waitFor(() => expect(onSessionExpired).toHaveBeenCalledOnce())
  })
})
