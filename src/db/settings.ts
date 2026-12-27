import { db } from './index.ts';
import { studioSettings } from './schema.ts';
import { eq } from 'drizzle-orm';
import { StudioSettings } from '../types.ts';
import { defaultSettings } from './seedData.ts';

export async function getSettings(): Promise<StudioSettings> {
  try {
    const rows = await db
      .select()
      .from(studioSettings)
      .where(eq(studioSettings.id, 'default'))
      .limit(1);
    if (rows.length > 0) {
      return {
        profile: rows[0].profile,
        team: rows[0].team,
        security: rows[0].security,
      };
    }

    // If not seeded yet, insert default idempotently
    await db
      .insert(studioSettings)
      .ignore()
      .values({
        id: 'default',
        profile: defaultSettings.profile,
        team: defaultSettings.team,
        security: defaultSettings.security,
      });

    return {
      profile: defaultSettings.profile,
      team: defaultSettings.team,
      security: defaultSettings.security,
    };
  } catch (error) {
    console.error('Database getSettings failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateSettings(updates: Partial<StudioSettings>): Promise<StudioSettings> {
  try {
    const current = await getSettings();
    const newSettings: StudioSettings = {
      profile: updates.profile ? { ...current.profile, ...updates.profile } : current.profile,
      team: updates.team ? updates.team : current.team,
      security: updates.security ? { ...current.security, ...updates.security } : current.security,
    };

    await db
      .insert(studioSettings)
      .values({
        id: 'default',
        profile: newSettings.profile,
        team: newSettings.team,
        security: newSettings.security,
      })
      .onDuplicateKeyUpdate({
        set: {
          profile: newSettings.profile,
          team: newSettings.team,
          security: newSettings.security,
          updatedAt: new Date(),
        },
      });

    return newSettings;
  } catch (error) {
    console.error('Database updateSettings failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
