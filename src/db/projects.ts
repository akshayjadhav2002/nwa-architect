import { db } from './index.ts';
import { projects } from './schema.ts';
import { eq, desc } from 'drizzle-orm';
import { Project } from '../types.ts';

function normalizeGallery(gallery: unknown, imageUrl: string): string[] {
  if (Array.isArray(gallery) && gallery.length > 0) {
    return gallery.slice(0, 6);
  }
  return imageUrl ? [imageUrl] : [];
}

function mapProjectRow(r: typeof projects.$inferSelect): Project {
  return {
    id: r.id,
    title: r.title,
    category: r.category as Project['category'],
    location: r.location,
    year: r.year,
    description: r.description,
    imageUrl: r.imageUrl,
    gallery: normalizeGallery(r.gallery, r.imageUrl),
    status: r.status as Project['status'],
    isFeatured: Boolean(r.isFeatured),
    lastEdited: r.lastEdited || undefined,
    editedBy: r.editedBy || undefined,
  };
}

export async function getAllProjects(): Promise<Project[]> {
  try {
    const rows = await db.select().from(projects).orderBy(desc(projects.createdAt));
    return rows.map(mapProjectRow);
  } catch (error) {
    console.error('Database getAllProjects failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getProjectById(id: string): Promise<Project | null> {
  try {
    const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    if (!row) return null;
    return mapProjectRow(row);
  } catch (error) {
    console.error(`Database getProjectById failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export interface CreateProjectInput {
  id?: string;
  title: string;
  category: Project['category'];
  location: string;
  year: number;
  description: string;
  imageUrl: string;
  gallery?: string[];
  status?: Project['status'];
  isFeatured?: boolean;
  lastEdited?: string;
  editedBy?: string;
}

export async function createProject(projectData: CreateProjectInput): Promise<Project> {
  try {
    const id = projectData.id || `proj-${Date.now()}`;
    const gallery = normalizeGallery(projectData.gallery, projectData.imageUrl);

    await db.insert(projects).values({
      id,
      title: projectData.title,
      category: projectData.category,
      location: projectData.location,
      year: projectData.year,
      description: projectData.description,
      imageUrl: projectData.imageUrl,
      gallery,
      status: projectData.status || 'In Progress',
      isFeatured: Boolean(projectData.isFeatured),
      lastEdited: projectData.lastEdited || 'Just now',
      editedBy: projectData.editedBy || 'Admin',
    });

    const inserted = await getProjectById(id);
    if (!inserted) {
      throw new Error('Failed to load newly created project.');
    }
    return inserted;
  } catch (error) {
    console.error('Database createProject failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<Project | null> {
  try {
    const updateValues: Record<string, any> = {
      lastEdited: 'Just now',
      editedBy: updates.editedBy || 'Admin',
    };

    if (updates.title !== undefined) updateValues.title = updates.title;
    if (updates.category !== undefined) updateValues.category = updates.category;
    if (updates.location !== undefined) updateValues.location = updates.location;
    if (updates.year !== undefined) updateValues.year = updates.year;
    if (updates.description !== undefined) updateValues.description = updates.description;
    if (updates.imageUrl !== undefined) updateValues.imageUrl = updates.imageUrl;
    if (updates.gallery !== undefined) {
      updateValues.gallery = Array.isArray(updates.gallery) ? updates.gallery.slice(0, 6) : [];
    }
    if (updates.status !== undefined) updateValues.status = updates.status;
    if (updates.isFeatured !== undefined) updateValues.isFeatured = Boolean(updates.isFeatured);

    await db.update(projects).set(updateValues).where(eq(projects.id, id));
    return getProjectById(id);
  } catch (error) {
    console.error(`Database updateProject failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteProject(id: string): Promise<boolean> {
  try {
    const [result] = await db.delete(projects).where(eq(projects.id, id));
    return (result?.affectedRows ?? 0) > 0;
  } catch (error) {
    console.error(`Database deleteProject failed for ${id}:`, error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
