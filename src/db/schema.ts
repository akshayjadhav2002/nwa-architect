import { pgTable, text, integer, timestamp, jsonb, serial, boolean } from 'drizzle-orm/pg-core';
import type { StudioProfile, TeamMember } from '../types.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const adminAccounts = pgTable('admin_accounts', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('editor'), // 'owner' | 'editor'
  status: text('status').notNull().default('active'), // 'active' | 'disabled'
  passwordHash: text('password_hash').notNull(),
  passwordSalt: text('password_salt').notNull(),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  tokenVersion: integer('token_version').notNull().default(1),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const projects = pgTable('projects', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  location: text('location').notNull(),
  year: integer('year').notNull(),
  description: text('description').notNull(),
  imageUrl: text('image_url').notNull(),
  gallery: jsonb('gallery').$type<string[]>().default([]),
  status: text('status').notNull().default('In Progress'),
  isFeatured: boolean('is_featured').notNull().default(false),
  lastEdited: text('last_edited').default('Just now'),
  editedBy: text('edited_by').default('Admin'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const jobs = pgTable('jobs', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  department: text('department').notNull(),
  location: text('location').notNull(),
  status: text('status').notNull().default('Active'),
  postedDate: text('posted_date').notNull(),
  description: text('description').notNull(),
  requirements: jsonb('requirements').$type<string[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const applications = pgTable('applications', {
  id: text('id').primaryKey(),
  candidateName: text('candidate_name').notNull(),
  position: text('position').notNull(),
  appliedDate: text('applied_date').notNull(),
  status: text('status').notNull().default('New'),
  email: text('email').notNull(),
  phone: text('phone').default(''),
  portfolioUrl: text('portfolio_url').default(''),
  avatarUrl: text('avatar_url'),
  experienceSummary: jsonb('experience_summary').$type<Array<{
    role: string;
    company: string;
    period: string;
    description?: string;
  }>>(),
  attachments: jsonb('attachments').$type<Array<{
    name: string;
    url: string;
    type: string;
  }>>(),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const contactInquiries = pgTable('contact_inquiries', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').default(''),
  projectType: text('project_type').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('New'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const studioSettings = pgTable('studio_settings', {
  id: text('id').primaryKey().default('default'),
  profile: jsonb('profile').$type<StudioProfile>().notNull(),
  team: jsonb('team').$type<TeamMember[]>().notNull(),
  security: jsonb('security').$type<{
    twoFactorEnabled: boolean;
  }>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});
