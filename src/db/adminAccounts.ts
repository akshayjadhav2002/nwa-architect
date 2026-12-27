import crypto from 'crypto';
import { eq, asc, and } from 'drizzle-orm';
import { db } from './index.ts';
import { adminAccounts } from './schema.ts';
import type { AdminAccount, AdminRole } from '../types.ts';
import {
  hashPassword,
  isEmailInEnvAllowlist,
  normalizeEmail,
} from '../lib/authSecurity.ts';

export type AdminAccountRow = typeof adminAccounts.$inferSelect;

function toIsoString(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function toPublicAdminAccount(row: AdminAccountRow): AdminAccount {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role === 'owner' ? 'owner' : 'editor',
    status: row.status === 'disabled' ? 'disabled' : 'active',
    mustChangePassword: Boolean(row.mustChangePassword),
    lastLoginAt: toIsoString(row.lastLoginAt),
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
    inEnvAllowlist: isEmailInEnvAllowlist(row.email),
  };
}

export async function getAllAdminAccounts(): Promise<AdminAccount[]> {
  const rows = await db
    .select()
    .from(adminAccounts)
    .orderBy(asc(adminAccounts.createdAt));
  return rows.map(toPublicAdminAccount);
}

export async function getAdminAccountByEmail(email: string): Promise<AdminAccountRow | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const rows = await db
    .select()
    .from(adminAccounts)
    .where(eq(adminAccounts.email, normalized))
    .limit(1);
  return rows[0] || null;
}

export async function getAdminAccountById(id: string): Promise<AdminAccountRow | null> {
  if (!id) return null;
  const rows = await db
    .select()
    .from(adminAccounts)
    .where(eq(adminAccounts.id, id))
    .limit(1);
  return rows[0] || null;
}

export async function countActiveOwners(): Promise<number> {
  const rows = await db
    .select({ id: adminAccounts.id, passwordHash: adminAccounts.passwordHash })
    .from(adminAccounts)
    .where(and(eq(adminAccounts.role, 'owner'), eq(adminAccounts.status, 'active')));
  return rows.filter((r) => Boolean(r.passwordHash)).length;
}

export async function createAdminAccount(input: {
  email: string;
  name: string;
  role: AdminRole;
  password: string;
  status?: 'active' | 'disabled';
  mustChangePassword?: boolean;
}): Promise<AdminAccountRow> {
  const normalized = normalizeEmail(input.email);
  const { hash, salt } = hashPassword(input.password);
  const id = `adm-${crypto.randomUUID()}`;

  await db.insert(adminAccounts).values({
    id,
    email: normalized,
    name: input.name.trim(),
    role: input.role,
    status: input.status || 'active',
    passwordHash: hash,
    passwordSalt: salt,
    mustChangePassword: Boolean(input.mustChangePassword),
    tokenVersion: 1,
    updatedAt: new Date(),
  });

  const created = await getAdminAccountById(id);
  if (!created) {
    throw new Error('Failed to retrieve newly created admin account.');
  }
  return created;
}

export async function updateAdminAccountMeta(
  id: string,
  updates: {
    name?: string;
    role?: AdminRole;
    status?: 'active' | 'disabled';
  }
): Promise<AdminAccountRow | null> {
  const existing = await getAdminAccountById(id);
  if (!existing) return null;

  const nextRole = updates.role ?? (existing.role === 'owner' ? 'owner' : 'editor');
  const nextStatus = updates.status ?? (existing.status === 'disabled' ? 'disabled' : 'active');
  const shouldBumpTokenVersion =
    nextRole !== existing.role || nextStatus !== existing.status;

  await db
    .update(adminAccounts)
    .set({
      name: updates.name !== undefined ? updates.name.trim() : existing.name,
      role: nextRole,
      status: nextStatus,
      tokenVersion: shouldBumpTokenVersion ? existing.tokenVersion + 1 : existing.tokenVersion,
      updatedAt: new Date(),
    })
    .where(eq(adminAccounts.id, id));

  return getAdminAccountById(id);
}

export async function updateAdminPassword(
  id: string,
  newPassword: string,
  mustChangePassword = false
): Promise<AdminAccountRow | null> {
  const existing = await getAdminAccountById(id);
  if (!existing) return null;

  const { hash, salt } = hashPassword(newPassword);
  await db
    .update(adminAccounts)
    .set({
      passwordHash: hash,
      passwordSalt: salt,
      mustChangePassword,
      tokenVersion: existing.tokenVersion + 1,
      updatedAt: new Date(),
    })
    .where(eq(adminAccounts.id, id));

  return getAdminAccountById(id);
}

export async function revokeAdminSessions(id: string): Promise<boolean> {
  const existing = await getAdminAccountById(id);
  if (!existing) return false;

  await db
    .update(adminAccounts)
    .set({
      tokenVersion: existing.tokenVersion + 1,
      updatedAt: new Date(),
    })
    .where(eq(adminAccounts.id, id));

  return true;
}

export async function recordAdminLogin(id: string): Promise<void> {
  await db
    .update(adminAccounts)
    .set({ lastLoginAt: new Date() })
    .where(eq(adminAccounts.id, id));
}

export async function deleteAdminAccount(id: string): Promise<boolean> {
  const [result] = await db.delete(adminAccounts).where(eq(adminAccounts.id, id));
  return (result?.affectedRows ?? 0) > 0;
}
