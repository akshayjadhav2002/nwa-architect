import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string) {
  try {
    await db
      .insert(users)
      .values({
        uid,
        email,
      })
      .onDuplicateKeyUpdate({
        set: {
          email,
        },
      });

    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database user sync failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
