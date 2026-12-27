import { db } from './index.ts';
import { contactInquiries } from './schema.ts';
import { eq, desc } from 'drizzle-orm';
import { ContactInquiry } from '../types.ts';

function formatCreatedAt(val: Date | string | null | undefined): string {
  if (!val) return new Date().toISOString().split('T')[0];
  const dateObj = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(dateObj.getTime())) return new Date().toISOString().split('T')[0];
  return dateObj.toISOString().split('T')[0];
}

function mapInquiryRow(r: typeof contactInquiries.$inferSelect): ContactInquiry {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone || '',
    projectType: r.projectType,
    message: r.message,
    status: (r.status as 'New' | 'Contacted') || 'New',
    createdAt: formatCreatedAt(r.createdAt),
  };
}

export async function getAllInquiries(): Promise<ContactInquiry[]> {
  try {
    const rows = await db.select().from(contactInquiries).orderBy(desc(contactInquiries.createdAt));
    return rows.map(mapInquiryRow);
  } catch (error) {
    console.error('Database getAllInquiries failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getInquiryById(id: string): Promise<ContactInquiry | null> {
  try {
    const [row] = await db.select().from(contactInquiries).where(eq(contactInquiries.id, id)).limit(1);
    return row ? mapInquiryRow(row) : null;
  } catch (error) {
    console.error(`Database getInquiryById failed for ${id}:`, error);
    return null;
  }
}

export interface CreateInquiryInput {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  projectType: string;
  message: string;
  status?: 'New' | 'Contacted';
  createdAt?: string;
}

export async function createInquiry(inquiryData: CreateInquiryInput): Promise<ContactInquiry> {
  try {
    const id = inquiryData.id || `inq-${Date.now()}`;
    await db.insert(contactInquiries).values({
      id,
      name: inquiryData.name,
      email: inquiryData.email,
      phone: inquiryData.phone || '',
      projectType: inquiryData.projectType,
      message: inquiryData.message,
      status: inquiryData.status || 'New',
    });

    const inserted = await getInquiryById(id);
    if (!inserted) {
      throw new Error('Failed to load newly created inquiry.');
    }
    return inserted;
  } catch (error) {
    console.error('Database createInquiry failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateInquiry(
  id: string,
  data: Partial<ContactInquiry>
): Promise<ContactInquiry | null> {
  try {
    const updateValues: Record<string, any> = {};
    if (data.name !== undefined) updateValues.name = data.name;
    if (data.email !== undefined) updateValues.email = data.email;
    if (data.phone !== undefined) updateValues.phone = data.phone;
    if (data.projectType !== undefined) updateValues.projectType = data.projectType;
    if (data.message !== undefined) updateValues.message = data.message;
    if (data.status !== undefined) updateValues.status = data.status;

    if (Object.keys(updateValues).length > 0) {
      await db.update(contactInquiries).set(updateValues).where(eq(contactInquiries.id, id));
    }
    return getInquiryById(id);
  } catch (error) {
    console.error(`Database updateInquiry failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteInquiry(id: string): Promise<boolean> {
  try {
    const [result] = await db.delete(contactInquiries).where(eq(contactInquiries.id, id));
    return (result?.affectedRows ?? 0) > 0;
  } catch (error) {
    console.error(`Database deleteInquiry failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
