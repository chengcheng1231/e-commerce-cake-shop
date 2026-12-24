'use client'

import { useState } from 'react'
import { en } from '../../locales/en'

const aud = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
})
export function price(cents: number) {
  return aud.format(cents / 100)
}
export function range(low: number | null, high: number | null) {
  if (low === null) return en.unavailable
  return high === null || high === low
    ? price(low)
    : [price(low), price(high)].join(' – ')
}

export function Photo({ src, alt }: { src: string | null; alt: string }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) return <span className="missing">{en.noPhoto}</span>
  return <img src={src} alt={alt} onError={() => setBroken(true)} />
}
