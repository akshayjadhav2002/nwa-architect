import { db, pool } from './index.ts';
import { projects, jobs, studioSettings } from './schema.ts';
import { seedProjects, seedJobs, defaultSettings } from './seedData.ts';

const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS \`users\` (
    \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    \`uid\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(255) NOT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`users_uid_unique\` (\`uid\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_accounts\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(255) NOT NULL,
    \`name\` VARCHAR(255) NOT NULL,
    \`role\` VARCHAR(32) NOT NULL DEFAULT 'editor',
    \`status\` VARCHAR(32) NOT NULL DEFAULT 'active',
    \`password_hash\` VARCHAR(255) NOT NULL,
    \`password_salt\` VARCHAR(255) NOT NULL,
    \`must_change_password\` TINYINT(1) NOT NULL DEFAULT 0,
    \`token_version\` INT NOT NULL DEFAULT 1,
    \`last_login_at\` DATETIME NULL DEFAULT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`admin_accounts_email_unique\` (\`email\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`projects\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`title\` VARCHAR(255) NOT NULL,
    \`category\` VARCHAR(100) NOT NULL,
    \`location\` VARCHAR(255) NOT NULL,
    \`year\` INT NOT NULL,
    \`description\` TEXT NOT NULL,
    \`image_url\` LONGTEXT NOT NULL,
    \`gallery\` JSON NULL,
    \`status\` VARCHAR(64) NOT NULL DEFAULT 'In Progress',
    \`is_featured\` TINYINT(1) NOT NULL DEFAULT 0,
    \`last_edited\` VARCHAR(100) NULL DEFAULT 'Just now',
    \`edited_by\` VARCHAR(255) NULL DEFAULT 'Admin',
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    KEY \`projects_category_idx\` (\`category\`),
    KEY \`projects_featured_idx\` (\`is_featured\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`jobs\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`title\` VARCHAR(255) NOT NULL,
    \`department\` VARCHAR(128) NOT NULL,
    \`location\` VARCHAR(255) NOT NULL,
    \`status\` VARCHAR(64) NOT NULL DEFAULT 'Active',
    \`posted_date\` VARCHAR(100) NOT NULL,
    \`description\` TEXT NOT NULL,
    \`requirements\` JSON NOT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    KEY \`jobs_status_idx\` (\`status\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`applications\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`candidate_name\` VARCHAR(255) NOT NULL,
    \`position\` VARCHAR(255) NOT NULL,
    \`applied_date\` VARCHAR(100) NOT NULL,
    \`status\` VARCHAR(64) NOT NULL DEFAULT 'New',
    \`email\` VARCHAR(255) NOT NULL,
    \`phone\` VARCHAR(64) NULL DEFAULT '',
    \`portfolio_url\` VARCHAR(512) NULL DEFAULT '',
    \`avatar_url\` VARCHAR(1024) NULL DEFAULT NULL,
    \`experience_summary\` JSON NULL,
    \`attachments\` JSON NULL,
    \`notes\` TEXT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    KEY \`applications_status_idx\` (\`status\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`contact_inquiries\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`name\` VARCHAR(255) NOT NULL,
    \`email\` VARCHAR(255) NOT NULL,
    \`phone\` VARCHAR(64) NULL DEFAULT '',
    \`project_type\` VARCHAR(128) NOT NULL,
    \`message\` TEXT NOT NULL,
    \`status\` VARCHAR(64) NOT NULL DEFAULT 'New',
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    KEY \`contact_inquiries_status_idx\` (\`status\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`studio_settings\` (
    \`id\` VARCHAR(64) NOT NULL DEFAULT 'default',
    \`profile\` JSON NOT NULL,
    \`team\` JSON NOT NULL,
    \`security\` JSON NOT NULL,
    \`updated_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
];

export async function ensureDatabaseSchema(): Promise<void> {
  const missingVars = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'].filter(
    (key) => !process.env[key]
  );
  if (missingVars.length > 0) {
    console.warn(
      `MySQL initialization skipped: missing dashboard secret(s): ${missingVars.join(', ')}`
    );
    return;
  }

  for (const statement of SCHEMA_STATEMENTS) {
    await pool.query(statement);
  }
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  try {
    await ensureDatabaseSchema();

    const missingVars = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'].filter(
      (key) => !process.env[key]
    );
    if (missingVars.length > 0) return;

    // 1. Projects
    const existingProjects = await db.select({ id: projects.id }).from(projects).limit(1);
    if (existingProjects.length === 0) {
      console.log('Seeding initial projects to MySQL...');
      for (const p of seedProjects) {
        await db
          .insert(projects)
          .ignore()
          .values({
            id: p.id,
            title: p.title,
            category: p.category,
            location: p.location,
            year: p.year,
            description: p.description,
            imageUrl: p.imageUrl,
            gallery: p.gallery || [p.imageUrl],
            status: p.status,
            isFeatured: Boolean(p.isFeatured),
            lastEdited: p.lastEdited || 'Just now',
            editedBy: p.editedBy || 'Admin',
          });
      }
    }

    // 2. Jobs
    const existingJobs = await db.select({ id: jobs.id }).from(jobs).limit(1);
    if (existingJobs.length === 0) {
      console.log('Seeding initial jobs to MySQL...');
      for (const j of seedJobs) {
        await db
          .insert(jobs)
          .ignore()
          .values({
            id: j.id,
            title: j.title,
            department: j.department,
            location: j.location,
            status: j.status,
            postedDate: j.postedDate,
            description: j.description,
            requirements: j.requirements,
          });
      }
    }

    // 3. Studio Settings (applications, contact_inquiries, and admin_accounts intentionally start empty)
    const existingSettings = await db
      .select({ id: studioSettings.id })
      .from(studioSettings)
      .limit(1);
    if (existingSettings.length === 0) {
      console.log('Seeding initial studio settings to MySQL...');
      await db
        .insert(studioSettings)
        .ignore()
        .values({
          id: 'default',
          profile: defaultSettings.profile,
          team: defaultSettings.team,
          security: defaultSettings.security,
        });
    }

    console.log('MySQL schema initialization and selective seeding completed.');
  } catch (error) {
    console.error('Error initializing/seeding MySQL database:', error);
  }
}
