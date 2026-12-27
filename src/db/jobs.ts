import { db } from './index.ts';
import { jobs } from './schema.ts';
import { eq, desc } from 'drizzle-orm';
import { JobPosting } from '../types.ts';

function mapJobRow(r: typeof jobs.$inferSelect): JobPosting {
  return {
    id: r.id,
    title: r.title,
    department: r.department as JobPosting['department'],
    location: r.location,
    status: r.status as JobPosting['status'],
    postedDate: r.postedDate,
    description: r.description,
    requirements: Array.isArray(r.requirements) ? r.requirements : [],
  };
}

export async function getAllJobs(): Promise<JobPosting[]> {
  try {
    const rows = await db.select().from(jobs).orderBy(desc(jobs.createdAt));
    return rows.map(mapJobRow);
  } catch (error) {
    console.error('Database getAllJobs failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getJobById(id: string): Promise<JobPosting | null> {
  try {
    const [row] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
    return row ? mapJobRow(row) : null;
  } catch (error) {
    console.error(`Database getJobById failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export interface CreateJobInput {
  id?: string;
  title: string;
  department: JobPosting['department'];
  location: string;
  status?: JobPosting['status'];
  postedDate?: string;
  description: string;
  requirements: string[];
}

export async function createJob(jobData: CreateJobInput): Promise<JobPosting> {
  try {
    const id = jobData.id || `job-${Date.now()}`;
    await db.insert(jobs).values({
      id,
      title: jobData.title,
      department: jobData.department,
      location: jobData.location,
      status: jobData.status || 'Active',
      postedDate:
        jobData.postedDate ||
        new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      description: jobData.description,
      requirements: jobData.requirements || [],
    });

    const inserted = await getJobById(id);
    if (!inserted) {
      throw new Error('Failed to load newly created job.');
    }
    return inserted;
  } catch (error) {
    console.error('Database createJob failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateJob(id: string, updates: Partial<JobPosting>): Promise<JobPosting | null> {
  try {
    const updateValues: Record<string, any> = {};

    if (updates.title !== undefined) updateValues.title = updates.title;
    if (updates.department !== undefined) updateValues.department = updates.department;
    if (updates.location !== undefined) updateValues.location = updates.location;
    if (updates.status !== undefined) updateValues.status = updates.status;
    if (updates.description !== undefined) updateValues.description = updates.description;
    if (updates.requirements !== undefined) updateValues.requirements = updates.requirements;
    if (updates.postedDate !== undefined) updateValues.postedDate = updates.postedDate;

    if (Object.keys(updateValues).length > 0) {
      await db.update(jobs).set(updateValues).where(eq(jobs.id, id));
    }
    return getJobById(id);
  } catch (error) {
    console.error(`Database updateJob failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteJob(id: string): Promise<boolean> {
  try {
    const [result] = await db.delete(jobs).where(eq(jobs.id, id));
    return (result?.affectedRows ?? 0) > 0;
  } catch (error) {
    console.error(`Database deleteJob failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
