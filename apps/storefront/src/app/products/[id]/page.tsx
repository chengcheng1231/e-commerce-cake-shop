import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { loadProduct } from '../../../catalog-api'
import { en } from '../../../locales/en'
import { ImageGallery, ProductOptions } from '../ProductDetails'
import '../../catalog.css'

type Props = { params: Promise<{ id: string }> }

async function getPublishedProduct(params: Props['params']) {
  const { id } = await params
  const product = await loadProduct(id)
  if (!product) notFound()
  return product
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getPublishedProduct(params)
  const title = `${product.name} | ${en.title}`
  const description =
    product.description.trim() || `${product.name} · ${product.category.name}`
  const cover = product.images[0]?.imageUrl
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: cover ? [{ url: cover, alt: product.name }] : [],
    },
  }
}

export default async function ProductPage({ params }: Props) {
  const product = await getPublishedProduct(params)
  return (
    <main className="catalog">
      <Link href="/products">{en.back}</Link>
      <div className="product-detail" key={product.id}>
        <ImageGallery images={product.images} name={product.name} />
        <section>
          <small>{product.category.name}</small>
          <h1>{product.name}</h1>
          <p className="description">{product.description}</p>
          <ProductOptions
            variants={product.variants}
            optionGroups={product.optionGroups}
          />
        </section>
      </div>
    </main>
  )
}
