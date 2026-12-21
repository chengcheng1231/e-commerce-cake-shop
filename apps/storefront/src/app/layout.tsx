import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { en } from '../locales/en'

export const metadata: Metadata = { title: en.title }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
