import type { NextConfig } from 'next'

const config: NextConfig = {
  async rewrites() {
    const target = process.env.API_PROXY_TARGET?.replace(/\/$/, '')
    if (!target) return []
    return ['/api/categories', '/api/products', '/api/products/:id'].map(
      (source) => ({ source, destination: target + source }),
    )
  },
}

export default config
