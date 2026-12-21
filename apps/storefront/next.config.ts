import type { NextConfig } from 'next'

const config: NextConfig = {
  async rewrites() {
    const target = process.env.API_PROXY_TARGET
    return target
      ? [
          {
            source: '/api/categories',
            destination: `${target.replace(/\/$/, '')}/api/categories`,
          },
        ]
      : []
  },
}

export default config
