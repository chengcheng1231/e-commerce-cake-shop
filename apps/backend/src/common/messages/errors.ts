import {
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_SLUG_MAX_LENGTH,
} from '@cake-shop/shared/constants/category';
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
    invalidName: `Name must be between 1 and ${CATEGORY_NAME_MAX_LENGTH} characters`,
    invalidSlug: `Slug must contain lowercase letters, numbers, or hyphens and be at most ${CATEGORY_SLUG_MAX_LENGTH} characters`,
    slugConflict: 'Category slug already exists',
    notFound: 'Category not found',
    inUse:
      'This category contains products. Please move them to another category or delete them before deleting this category.',
  },
  product: {
    invalidId: 'Invalid product ID',
    invalidRelatedId: (field: string) => `Invalid or duplicate ID in ${field}`,
    invalidField: (field: string, reason: string) =>
      `${field || 'product'}: ${reason}`,
    notFound: 'Product not found',
  },
} as const;
