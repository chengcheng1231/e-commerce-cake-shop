export const ERROR_MESSAGES = {
  catalog: {
    missingApiTarget: 'API_PROXY_TARGET is required for the storefront',
    requestFailed: (status: number) => `Catalogue request failed (${status})`,
  },
} as const
