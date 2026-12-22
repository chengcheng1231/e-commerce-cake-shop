import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import {
  createProductSchema,
  updateProductSchema,
} from '@cake-shop/shared/schemas/product'
import {
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_OPTION_NAME_MAX_LENGTH,
} from '@cake-shop/shared/constants/product'
import { en } from '../locales/en'
import type {
  AdminProductDetail,
  Category,
  CreateProductRequest,
  UpdateProductRequest,
} from '@cake-shop/shared'

const t = en.products

function Photo({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const src = URL.createObjectURL(file)
    if (image.current) image.current.src = src
    return () => URL.revokeObjectURL(src)
  }, [file])
  return <img ref={image} alt={file.name} />
}

interface FormProps {
  initial: AdminProductDetail | null
  categories: Category[]
  pending: boolean
  apiError: string
  onCreate: (body: CreateProductRequest) => void
  onUpdate: (id: number, body: UpdateProductRequest) => void
  onCancel: () => void
}

type Draft = Omit<
  CreateProductRequest,
  'images' | 'variants' | 'optionGroups'
> & {
  variants: NonNullable<UpdateProductRequest['variants']>
  optionGroups: NonNullable<UpdateProductRequest['optionGroups']>
}

export function ProductForm({
  initial,
  categories,
  pending,
  apiError,
  onCreate,
  onUpdate,
  onCancel,
}: FormProps) {
  const [draft, setDraft] = useState<Draft>(() => ({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    isActive: initial?.isActive ?? false,
    categoryId: initial?.category.id ?? 0,
    variants: initial?.variants ?? [],
    optionGroups: initial?.optionGroups ?? [],
  }))
  const [images, setImages] = useState(initial?.images ?? [])
  const [photos, setPhotos] = useState<File[]>([])
  const [error, setError] = useState('')
  const { variants, optionGroups } = draft
  function update(change: Partial<Draft>) {
    setDraft({ ...draft, ...change })
    setError('')
  }

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    if (!initial) {
      const result = createProductSchema.safeParse({ ...draft, images: [] })
      if (!result.success) {
        setError(t.invalid)
        return
      }
      onCreate(result.data)
      return
    }

    // PATCH replaces supplied arrays. Leave untouched collections out of the request.
    const changes: UpdateProductRequest = {}
    if (draft.name !== initial.name) changes.name = draft.name
    if (draft.description !== initial.description)
      changes.description = draft.description
    if (draft.isActive !== initial.isActive) changes.isActive = draft.isActive
    if (draft.categoryId !== initial.category.id)
      changes.categoryId = draft.categoryId
    if (variants !== initial.variants) changes.variants = variants
    if (optionGroups !== initial.optionGroups)
      changes.optionGroups = optionGroups
    if (images !== initial.images)
      changes.images = images.map(({ id }, sortOrder) => ({ id, sortOrder }))
    if (!Object.keys(changes).length) {
      setError(t.unchanged)
      return
    }
    const result = updateProductSchema.safeParse(changes)
    if (!result.success) {
      setError(t.invalid)
      return
    }
    setError('')
    onUpdate(initial.id, result.data)
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={pending}>
        <legend>{t.title}</legend>
        <label>
          {t.name}
          <input
            required
            maxLength={PRODUCT_NAME_MAX_LENGTH}
            value={draft.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
        <label>
          {t.category}
          <select
            required
            value={draft.categoryId || ''}
            onChange={(e) => update({ categoryId: Number(e.target.value) })}
          >
            <option value="">{t.select}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.description}
          <textarea
            rows={3}
            value={draft.description}
            onChange={(e) => update({ description: e.target.value })}
          />
        </label>
        <label className="product-check">
          <input
            type="checkbox"
            checked={draft.isActive}
            onChange={(e) => update({ isActive: e.target.checked })}
          />
          {t.active}
        </label>
      </fieldset>
      <fieldset disabled={pending}>
        <legend>{t.photos}</legend>
        {images.length > 0 && <small>{t.first}</small>}
        {images.map((image, i) => (
          <div key={image.id} className="product-actions">
            <img src={image.imageUrl} alt={draft.name} />
            {!i && <small>{t.cover}</small>}
            <button
              type="button"
              disabled={!i}
              onClick={() =>
                setImages(images.toSpliced(i - 1, 2, image, images[i - 1]))
              }
            >
              {t.earlier}
            </button>
            <button
              type="button"
              disabled={i === images.length - 1}
              onClick={() =>
                setImages(images.toSpliced(i, 2, images[i + 1], image))
              }
            >
              {t.later}
            </button>
            <button
              type="button"
              onClick={() => setImages(images.toSpliced(i, 1))}
            >
              {t.remove}
            </button>
          </div>
        ))}
        <details>
          <summary>{t.previewLabel}</summary>
          <p className="preview-note">{t.preview}</p>
          <label>
            {t.addPhotos}
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                e.target.value = ''
                if (files.some((f) => !f.type.startsWith('image/'))) {
                  setError(t.invalidPhoto)
                  return
                }
                setError('')
                setPhotos([...photos, ...files])
              }}
            />
          </label>
          {photos.map((file, i) => (
            <div className="product-actions" key={i}>
              <Photo file={file} />
              <span>{file.name}</span>
              <button
                type="button"
                disabled={!i}
                onClick={() =>
                  setPhotos(photos.toSpliced(i - 1, 2, file, photos[i - 1]))
                }
              >
                {t.earlier}
              </button>
              <button
                type="button"
                disabled={i === photos.length - 1}
                onClick={() =>
                  setPhotos(photos.toSpliced(i, 2, photos[i + 1], file))
                }
              >
                {t.later}
              </button>
              <button
                type="button"
                onClick={() => setPhotos(photos.toSpliced(i, 1))}
              >
                {t.remove}
              </button>
            </div>
          ))}
        </details>
      </fieldset>
      <fieldset disabled={pending}>
        <legend>{t.variants}</legend>
        {variants.map((v, i) => (
          <div className="product-fields" key={i}>
            <label>
              {t.variantName}
              <input
                required
                maxLength={PRODUCT_OPTION_NAME_MAX_LENGTH}
                value={v.name}
                onChange={(e) =>
                  update({
                    variants: variants.with(i, { ...v, name: e.target.value }),
                  })
                }
              />
            </label>
            <Money
              label={t.price}
              cents={v.price}
              onChange={(price) =>
                update({ variants: variants.with(i, { ...v, price }) })
              }
            />
            <button
              type="button"
              onClick={() => update({ variants: variants.toSpliced(i, 1) })}
            >
              {t.remove}
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            update({ variants: [...variants, { name: '', price: 0 }] })
          }
        >
          {t.addVariant}
        </button>
      </fieldset>
      <fieldset disabled={pending}>
        <legend>{t.groups}</legend>
        {optionGroups.map((group, i) => {
          const change = (patch: Partial<typeof group>) =>
            update({
              optionGroups: optionGroups.with(i, { ...group, ...patch }),
            })
          return (
            <div className="product-group" key={i}>
              <div className="product-fields">
                <label>
                  {t.groupName}
                  <input
                    required
                    maxLength={PRODUCT_OPTION_NAME_MAX_LENGTH}
                    value={group.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </label>
                <label>
                  {t.min}
                  <input
                    required
                    type="number"
                    min={0}
                    value={
                      Number.isNaN(group.minSelections)
                        ? ''
                        : group.minSelections
                    }
                    onChange={(e) =>
                      change({ minSelections: e.target.valueAsNumber })
                    }
                  />
                </label>
                <label>
                  {t.max}
                  <input
                    required
                    type="number"
                    min={1}
                    value={
                      Number.isNaN(group.maxSelections)
                        ? ''
                        : group.maxSelections
                    }
                    onChange={(e) =>
                      change({ maxSelections: e.target.valueAsNumber })
                    }
                  />
                </label>
              </div>
              {group.values.map((v, j) => (
                <div className="product-fields" key={j}>
                  <label>
                    {t.optionName}
                    <input
                      required
                      maxLength={PRODUCT_OPTION_NAME_MAX_LENGTH}
                      value={v.name}
                      onChange={(e) =>
                        change({
                          values: group.values.with(j, {
                            ...v,
                            name: e.target.value,
                          }),
                        })
                      }
                    />
                  </label>
                  <Money
                    label={t.extra}
                    cents={v.extraPrice}
                    onChange={(extraPrice) =>
                      change({
                        values: group.values.with(j, { ...v, extraPrice }),
                      })
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      change({ values: group.values.toSpliced(j, 1) })
                    }
                  >
                    {t.remove}
                  </button>
                </div>
              ))}
              <div className="product-actions">
                <button
                  type="button"
                  onClick={() =>
                    change({
                      values: [...group.values, { name: '', extraPrice: 0 }],
                    })
                  }
                >
                  {t.addOption}
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() =>
                    update({ optionGroups: optionGroups.toSpliced(i, 1) })
                  }
                >
                  {t.removeGroup}
                </button>
              </div>
            </div>
          )
        })}
        <button
          type="button"
          onClick={() =>
            update({
              optionGroups: [
                ...optionGroups,
                { name: '', minSelections: 0, maxSelections: 1, values: [] },
              ],
            })
          }
        >
          {t.addGroup}
        </button>
      </fieldset>
      {(error || apiError) && <p role="alert">{error || apiError}</p>}
      <div className="product-actions product-submit">
        <button type="submit" disabled={pending} className="primary">
          {pending ? t.saving : t.save}
        </button>
        <button type="button" disabled={pending} onClick={onCancel}>
          {t.cancel}
        </button>
      </div>
    </form>
  )
}

function Money({
  label,
  cents,
  onChange,
}: {
  label: string
  cents: number
  onChange: (value: number) => void
}) {
  return (
    <label>
      {label}
      <input
        required
        type="number"
        min={0}
        max={21474836.47}
        step="0.01"
        value={Number.isNaN(cents) ? '' : cents / 100}
        onChange={(e) => onChange(Math.round(e.target.valueAsNumber * 100))}
      />
    </label>
  )
}
