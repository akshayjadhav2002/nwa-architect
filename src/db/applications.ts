import { db } from './index.ts';
import { applications } from './schema.ts';
import { eq, desc } from 'drizzle-orm';
import { Application } from '../types.ts';

function mapApplicationRow(r: typeof applications.$inferSelect): Application {
  return {
    id: r.id,
    candidateName: r.candidateName,
    position: r.position,
    appliedDate: r.appliedDate,
    status: r.status as Application['status'],
    email: r.email,
    phone: r.phone || undefined,
    portfolioUrl: r.portfolioUrl || '',
    avatarUrl: r.avatarUrl || undefined,
    experienceSummary: Array.isArray(r.experienceSummary) ? r.experienceSummary : [],
    attachments: Array.isArray(r.attachments) ? r.attachments : [],
    notes: r.notes || undefined,
  };
}

export async function getAllApplications(): Promise<Application[]> {
  try {
    const rows = await db.select().from(applications).orderBy(desc(applications.createdAt));
    return rows.map(mapApplicationRow);
  } catch (error) {
    console.error('Database getAllApplications failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getApplicationById(id: string): Promise<Application | null> {
  try {
    const [row] = await db.select().from(applications).where(eq(applications.id, id)).limit(1);
    return row ? mapApplicationRow(row) : null;
  } catch (error) {
    console.error(`Database getApplicationById failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createApplication(
  appData: Omit<Application, 'id'> & { id?: string }
): Promise<Application> {
  try {
    const id = appData.id || `app-${Date.now()}`;
    await db.insert(applications).values({
      id,
      candidateName: appData.candidateName,
      position: appData.position,
      appliedDate:
        appData.appliedDate ||
        new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      status: appData.status || 'New',
      email: appData.email,
      phone: appData.phone || '',
      portfolioUrl: appData.portfolioUrl || '',
      avatarUrl: appData.avatarUrl || null,
      experienceSummary: appData.experienceSummary || [],
      attachments: appData.attachments || [],
      notes: appData.notes || '',
    });

    const inserted = await getApplicationById(id);
    if (!inserted) {
      throw new Error('Failed to load newly created application.');
    }
    return inserted;
  } catch (error) {
    console.error('Database createApplication failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateApplication(
  id: string,
  updates: Partial<Application>
): Promise<Application | null> {
  try {
    const updateValues: Record<string, any> = {};

    if (updates.candidateName !== undefined) updateValues.candidateName = updates.candidateName;
    if (updates.position !== undefined) updateValues.position = updates.position;
    if (updates.status !== undefined) updateValues.status = updates.status;
    if (updates.email !== undefined) updateValues.email = updates.email;
    if (updates.phone !== undefined) updateValues.phone = updates.phone;
    if (updates.portfolioUrl !== undefined) updateValues.portfolioUrl = updates.portfolioUrl;
    if (updates.avatarUrl !== undefined) updateValues.avatarUrl = updates.avatarUrl;
    if (updates.experienceSummary !== undefined) updateValues.experienceSummary = updates.experienceSummary;
    if (updates.attachments !== undefined) updateValues.attachments = updates.attachments;
    if (updates.notes !== undefined) updateValues.notes = updates.notes;

    if (Object.keys(updateValues).length > 0) {
      await db.update(applications).set(updateValues).where(eq(applications.id, id));
    }
    return getApplicationById(id);
  } catch (error) {
    console.error(`Database updateApplication failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteApplication(id: string): Promise<boolean> {
  try {
    const [result] = await db.delete(applications).where(eq(applications.id, id));
    return (result?.affectedRows ?? 0) > 0;
  } catch (error) {
    console.error(`Database deleteApplication failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
