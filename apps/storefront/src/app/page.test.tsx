// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Home from './page'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Storefront category browsing', () => {
  it('displays categories from the public API', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify([{ id: 1, name: 'Cakes', slug: 'cakes' }])),
    )
    render(<Home />)
    expect((await screen.findByText('Cakes')).tagName).toBe('LI')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/categories',
      expect.objectContaining({ cache: 'no-store' }),
    )
  })

  it('displays an empty state when no categories exist', async () => {
    fetchMock.mockResolvedValueOnce(new Response('[]'))
    render(<Home />)
    await screen.findByText('No categories available.')
  })

  it('allows customers to retry a failed category request', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: 1, name: 'Cakes', slug: 'cakes' }])),
      )
    render(<Home />)
    await screen.findByRole('alert')
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByText('Cakes')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
