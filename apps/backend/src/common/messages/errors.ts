export const ERROR_MESSAGES = {
  auth: {
    expectedJson: 'Expected application/json',
    googleCredentialRequired: 'Google credential is required',
    googleNotConfigured: 'Google sign-in is not configured',
    invalidGoogleCredential: 'Invalid Google credential',
    googleIdentityUnverified: 'Google identity could not be verified',
    adminAccessDenied: 'Admin access denied',
    invalidSession: 'Invalid or expired session',
  },
  category: {
    missingFields: 'Name and slug are required',
    emptyUpdate: 'At least one category field is required',
    invalidId: 'Invalid category ID',
    invalidName: 'Name must be between 1 and 100 characters',
    invalidSlug:
      'Slug must contain lowercase letters, numbers, or hyphens and be at most 100 characters',
    slugConflict: 'Category slug already exists',
    notFound: 'Category not found',
    inUse: 'Category is assigned to one or more products',
  },
  product: {
    invalidId: 'Invalid product ID',
    notFound: 'Product not found',
  },
} as const;
