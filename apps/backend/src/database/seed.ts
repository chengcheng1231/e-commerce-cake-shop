import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { and, eq, sql } from 'drizzle-orm';
import { DatabaseModule } from './database.module.js';
import { DatabaseService } from './database.service.js';
import {
  categories,
  products,
  productImages,
  productVariants,
  productOptionGroups,
  productOptionValues,
} from './schema/index.js';

const sampleProducts = [
  {
    categorySlug: 'cakes',
    name: 'Chocolate Cake',
    description: 'Sample chocolate sponge with chocolate cream.',
    images: [
      'https://placehold.co/800x800?text=Chocolate+Cake',
      'https://placehold.co/800x800?text=Cake+Slice',
    ],
    variants: [
      { name: '6 inch', price: 7000 },
      { name: '8 inch', price: 12000 },
    ],
    groups: [
      {
        name: 'Add-ons',
        minSelections: 0,
        maxSelections: 1,
        values: [{ name: 'Chocolate Plaque', extraPrice: 500 }],
      },
      {
        name: 'Dietary Options',
        minSelections: 0,
        maxSelections: 2,
        values: [
          { name: 'Gluten-friendly', extraPrice: 0 },
          { name: 'Nut-free', extraPrice: 0 },
        ],
      },
    ],
  },
  {
    categorySlug: 'cupcakes',
    name: 'Cupcakes',
    description: 'Sample cupcakes with a choice of flavour and frosting.',
    images: ['https://placehold.co/800x800?text=Cupcakes'],
    variants: [
      { name: '6 Pack', price: 3000 },
      { name: '12 Pack', price: 5500 },
    ],
    groups: [
      {
        name: 'Flavour',
        minSelections: 1,
        maxSelections: 1,
        values: [
          { name: 'Chocolate', extraPrice: 0 },
          { name: 'Vanilla', extraPrice: 0 },
        ],
      },
      {
        name: 'Frosting',
        minSelections: 1,
        maxSelections: 1,
        values: [
          { name: 'Chocolate Cream', extraPrice: 0 },
          { name: 'Vanilla Cream', extraPrice: 0 },
        ],
      },
    ],
  },
  {
    categorySlug: 'tasting-boxes',
    name: 'Tasting Box',
    description: 'Sample assorted cake tasting box.',
    images: ['https://placehold.co/800x800?text=Tasting+Box'],
    variants: [{ name: 'Default', price: 4500 }],
    groups: [
      {
        name: 'Flavour',
        minSelections: 1,
        maxSelections: 3,
        values: [
          { name: 'Chocolate', extraPrice: 0 },
          { name: 'Vanilla', extraPrice: 0 },
          { name: 'Matcha', extraPrice: 0 },
        ],
      },
    ],
  },
];

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
})
class SeedModule {}

async function seed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(SeedModule);

  try {
    const { db } = app.get(DatabaseService);

    await db.transaction(async (tx) => {
      // Serialize seed runs so concurrent executions cannot duplicate sample products.
      await tx.execute(sql`select pg_advisory_xact_lock(583291)`);
      await tx
        .insert(categories)
        .values([
          { name: 'Cakes', slug: 'cakes' },
          { name: 'Cupcakes', slug: 'cupcakes' },
          { name: 'Tasting Boxes', slug: 'tasting-boxes' },
        ])
        .onConflictDoNothing({ target: categories.slug });

      for (const sample of sampleProducts) {
        const [category] = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(eq(categories.slug, sample.categorySlug));
        if (!category)
          throw new Error(`Missing category: ${sample.categorySlug}`);

        const [existing] = await tx
          .select({ id: products.id })
          .from(products)
          .where(
            and(
              eq(products.categoryId, category.id),
              eq(products.name, sample.name),
            ),
          )
          .limit(1);
        if (existing) continue;

        const [product] = await tx
          .insert(products)
          .values({
            categoryId: category.id,
            name: sample.name,
            description: sample.description,
            isActive: true,
          })
          .returning({ id: products.id });
        await tx
          .insert(productImages)
          .values(
            sample.images.map((imageUrl, sortOrder) => ({
              productId: product.id,
              imageUrl,
              sortOrder,
            })),
          );
        await tx
          .insert(productVariants)
          .values(
            sample.variants.map((variant) => ({
              productId: product.id,
              ...variant,
            })),
          );

        for (const group of sample.groups) {
          const [optionGroup] = await tx
            .insert(productOptionGroups)
            .values({
              productId: product.id,
              name: group.name,
              minSelections: group.minSelections,
              maxSelections: group.maxSelections,
            })
            .returning({ id: productOptionGroups.id });
          await tx
            .insert(productOptionValues)
            .values(
              group.values.map((value) => ({
                groupId: optionGroup.id,
                ...value,
              })),
            );
        }
      }
    });
  } finally {
    await app.close();
  }
}

await seed();
