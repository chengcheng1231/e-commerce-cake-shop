// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import Home from './page'

afterEach(cleanup)

it('renders the storefront home page', () => {
  render(<Home />)
  expect(screen.getByRole('heading', { name: 'Cake Shop' })).toBeDefined()
})
