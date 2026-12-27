import {
  mysqlTable,
  varchar,
  text,
  longtext,
  int,
  timestamp,
  datetime,
  json,
  boolean,
  index,
} from 'drizzle-orm/mysql-core';
import type { StudioProfile, TeamMember } from '../types.ts';

export const users = mysqlTable('users', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  uid: varchar('uid', { length: 191 }).notNull().unique('users_uid_unique'),
  email: varchar('email', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const adminAccounts = mysqlTable('admin_accounts', {
  id: varchar('id', { length: 191 }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique('admin_accounts_email_unique'),
  name: varchar('name', { length: 255 }).notNull(),
  role: varchar('role', { length: 32 }).notNull().default('editor'), // 'owner' | 'editor'
  status: varchar('status', { length: 32 }).notNull().default('active'), // 'active' | 'disabled'
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  passwordSalt: varchar('password_salt', { length: 255 }).notNull(),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  tokenVersion: int('token_version').notNull().default(1),
  lastLoginAt: datetime('last_login_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const projects = mysqlTable(
  'projects',
  {
    id: varchar('id', { length: 191 }).primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    category: varchar('category', { length: 100 }).notNull(),
    location: varchar('location', { length: 255 }).notNull(),
    year: int('year').notNull(),
    description: text('description').notNull(),
    imageUrl: longtext('image_url').notNull(),
    gallery: json('gallery').$type<string[]>(),
    status: varchar('status', { length: 64 }).notNull().default('In Progress'),
    isFeatured: boolean('is_featured').notNull().default(false),
    lastEdited: varchar('last_edited', { length: 100 }).default('Just now'),
    editedBy: varchar('edited_by', { length: 255 }).default('Admin'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('projects_category_idx').on(table.category),
    index('projects_featured_idx').on(table.isFeatured),
  ]
);

export const jobs = mysqlTable(
  'jobs',
  {
    id: varchar('id', { length: 191 }).primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    department: varchar('department', { length: 128 }).notNull(),
    location: varchar('location', { length: 255 }).notNull(),
    status: varchar('status', { length: 64 }).notNull().default('Active'),
    postedDate: varchar('posted_date', { length: 100 }).notNull(),
    description: text('description').notNull(),
    requirements: json('requirements').$type<string[]>().notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('jobs_status_idx').on(table.status)]
);

export const applications = mysqlTable(
  'applications',
  {
    id: varchar('id', { length: 191 }).primaryKey(),
    candidateName: varchar('candidate_name', { length: 255 }).notNull(),
    position: varchar('position', { length: 255 }).notNull(),
    appliedDate: varchar('applied_date', { length: 100 }).notNull(),
    status: varchar('status', { length: 64 }).notNull().default('New'),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 64 }).default(''),
    portfolioUrl: varchar('portfolio_url', { length: 512 }).default(''),
    avatarUrl: varchar('avatar_url', { length: 1024 }),
    experienceSummary: json('experience_summary').$type<
      Array<{
        role: string;
        company: string;
        period: string;
        description?: string;
      }>
    >(),
    attachments: json('attachments').$type<
      Array<{
        name: string;
        url: string;
        type: string;
      }>
    >(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('applications_status_idx').on(table.status)]
);

export const contactInquiries = mysqlTable(
  'contact_inquiries',
  {
    id: varchar('id', { length: 191 }).primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 64 }).default(''),
    projectType: varchar('project_type', { length: 128 }).notNull(),
    message: text('message').notNull(),
    status: varchar('status', { length: 64 }).notNull().default('New'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('contact_inquiries_status_idx').on(table.status)]
);

export const studioSettings = mysqlTable('studio_settings', {
  id: varchar('id', { length: 64 }).primaryKey().default('default'),
  profile: json('profile').$type<StudioProfile>().notNull(),
  team: json('team').$type<TeamMember[]>().notNull(),
  security: json('security')
    .$type<{
      twoFactorEnabled: boolean;
    }>()
    .notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});
