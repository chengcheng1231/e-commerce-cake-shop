'use client'

import { useState } from 'react'
import type { ProductDetailResponse } from '@cake-shop/shared'
import { en } from '../../locales/en'
import { Photo, price } from './catalog'

export function ImageGallery({
  images,
  name,
}: Pick<ProductDetailResponse, 'images' | 'name'>) {
  const [photo, setPhoto] = useState(0)
  return (
    <div>
      <Photo key={photo} src={images[photo]?.imageUrl} alt={name} />
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((image, i) => (
            <button
              key={image.id}
              aria-label={en.photo(i + 1)}
              aria-pressed={i === photo}
              onClick={() => setPhoto(i)}
            >
              <Photo src={image.imageUrl} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function ProductOptions({
  variants,
  optionGroups,
}: Pick<ProductDetailResponse, 'variants' | 'optionGroups'>) {
  const [variantId, setVariantId] = useState(variants[0]?.id)
  const [choices, setChoices] = useState<Record<number, number[]>>({})
  const variant = variants.find((v) => v.id === variantId)
  const complete = optionGroups.every(
    (g) => (choices[g.id]?.length ?? 0) >= g.minSelections,
  )
  const extras = optionGroups
    .flatMap((g) => g.values.filter((v) => choices[g.id]?.includes(v.id)))
    .reduce((sum, v) => sum + v.extraPrice, 0)

  return (
    <>
      {variants.length > 0 && (
        <fieldset>
          <legend>{en.size}</legend>
          {variants.map((v) => (
            <label key={v.id}>
              <input
                type="radio"
                name="variant"
                checked={variantId === v.id}
                onChange={() => setVariantId(v.id)}
              />
              {v.name} <span>{price(v.price)}</span>
            </label>
          ))}
        </fieldset>
      )}
      {optionGroups.map((group) => {
        const selected = choices[group.id] ?? []
        const single = group.maxSelections === 1 && group.minSelections === 1
        return (
          <fieldset key={group.id}>
            <legend>{group.name}</legend>
            <small>
              {en.choices(group.minSelections, group.maxSelections)}
            </small>
            {group.values.map((v) => {
              const checked = selected.includes(v.id)
              return (
                <label key={v.id}>
                  <input
                    type={single ? 'radio' : 'checkbox'}
                    name={`group-${group.id}`}
                    checked={checked}
                    disabled={
                      !single &&
                      !checked &&
                      selected.length >= group.maxSelections
                    }
                    onChange={() => {
                      const next = single
                        ? [v.id]
                        : checked
                          ? selected.filter((id) => id !== v.id)
                          : [...selected, v.id]
                      setChoices({ ...choices, [group.id]: next })
                    }}
                  />
                  {v.name}
                  {v.extraPrice > 0 && <span>+{price(v.extraPrice)}</span>}
                </label>
              )
            })}
          </fieldset>
        )
      })}
      <div aria-live="polite" className="total">
        {variant ? (
          <>
            <strong>
              {complete ? en.total : en.subtotal}{' '}
              {price(variant.price + extras)}
            </strong>
            {!complete && <p>{en.required}</p>}
          </>
        ) : (
          en.unavailable
        )}
      </div>
    </>
  )
}
