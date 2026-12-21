import {
  ADMIN_EMAIL_MAX_LENGTH,
  ADMIN_NAME_MAX_LENGTH,
} from '@cake-shop/shared/constants/auth';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { createInterface } from 'node:readline/promises';
import { DatabaseModule } from '../database/database.module.js';
import { DatabaseService } from '../database/database.service.js';
import { adminUsers } from '../database/schema/auth.schema.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
})
class CreateAdminModule {}

async function createAdmin(): Promise<void> {
  const input = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let email: string;
  let name: string;

  try {
    email = (await input.question('Google email: ')).trim();
    name = (await input.question('Display name: ')).trim();
  } finally {
    input.close();
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > ADMIN_EMAIL_MAX_LENGTH
  ) {
    throw new Error('Enter a valid Google email address.');
  }
  if (!name || name.length > ADMIN_NAME_MAX_LENGTH) {
    throw new Error(
      `Display name must contain 1 to ${ADMIN_NAME_MAX_LENGTH} characters.`,
    );
  }

  const app = await NestFactory.createApplicationContext(CreateAdminModule, {
    logger: false,
  });

  try {
    const { db } = app.get(DatabaseService);
    const [admin] = await db
      .insert(adminUsers)
      .values({ email, name })
      .onConflictDoNothing({ target: adminUsers.email })
      .returning({ id: adminUsers.id });

    if (!admin) {
      throw new Error('An administrator with this email already exists.');
    }

    console.log(`Administrator created (ID: ${admin.id}).`);
  } finally {
    await app.close();
  }
}

try {
  await createAdmin();
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message.split('\n')[0]
      : 'Failed to create administrator.',
  );
  process.exitCode = 1;
}
