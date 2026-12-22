// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const admin = { id: 1, name: 'Test Admin', email: 'admin@example.com' }
const category = { id: 1, name: 'Cakes', slug: 'cakes' }
const fetchMock = vi.fn<typeof fetch>()

function LocationProbe() {
  return <output data-testid="path">{useLocation().pathname}</output>
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Dashboard navigation', () => {
  it('switches to category management without changing the dashboard route', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(admin))
      .mockResolvedValueOnce(Response.json([category]))
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
        <LocationProbe />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Dashboard' })
    await user.click(screen.getByRole('button', { name: 'Categories' }))
    await screen.findByRole('cell', { name: category.name })
    expect(screen.getByTestId('path').textContent).toBe('/dashboard')
    expect(
      screen
        .getByRole('button', { name: 'Categories' })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    await user.click(screen.getByRole('button', { name: 'Dashboard' }))
    await screen.findByRole('heading', { name: 'Dashboard' })
    expect(screen.queryByRole('cell', { name: category.name })).toBeNull()
    expect(screen.getByTestId('path').textContent).toBe('/dashboard')
  })

  it('loads Products on demand without leaving the dashboard', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(admin))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json([category]))
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
        <LocationProbe />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: 'Products' }))
    expect(screen.getByRole('heading', { name: 'Products' })).toBeTruthy()
    expect(screen.getByTestId('path').textContent).toBe('/dashboard')
    await screen.findByText('No products yet.')
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('redirects the previous categories route to the dashboard', async () => {
    fetchMock.mockResolvedValueOnce(Response.json(admin))
    render(
      <MemoryRouter initialEntries={['/categories']}>
        <App />
        <LocationProbe />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Dashboard' })
    expect(screen.getByTestId('path').textContent).toBe('/dashboard')
  })
})
