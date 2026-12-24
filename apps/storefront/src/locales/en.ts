export const en = {
  title: 'Cake Shop',
  browse: 'Browse products',
  products: 'Products',
  catalogDescription:
    'Browse plant-based cakes, cupcakes and tasting boxes. Compare sizes, prices and available extras.',
  category: 'Category',
  all: 'All categories',
  loading: 'Loading products…',
  loadingDetail: 'Loading product…',
  failed: 'Could not load the catalogue.',
  retry: 'Try again',
  empty: 'No products are available yet.',
  noMatches: 'No products in this category.',
  notFound: 'This product is no longer available.',
  back: 'Back to products',
  noPhoto: 'Photo unavailable',
  photo: (index: number) => `Show photo ${index}`,
  unavailable: 'Price unavailable',
  size: 'Size or pack',
  total: 'Total (AUD)',
  subtotal: 'Subtotal (AUD)',
  required: 'Complete the required choices to see your total.',
  choices: (min: number, max: number) =>
    min === 0
      ? `Optional · Choose up to ${max}`
      : min === max
        ? `Choose ${min}`
        : `Choose ${min} to ${max}`,
}
