-- =============================================================================
-- NWA Architects Studio — MySQL / MariaDB Database Schema
-- =============================================================================
-- Compatible with MySQL 5.7+, MySQL 8.0+, and MariaDB 10.3+ (GoDaddy cPanel / phpMyAdmin)
--
-- IMPORTANT:
-- 1. Create your database in cPanel -> MySQL Databases first (e.g., nwa_studio).
-- 2. Select that database in phpMyAdmin, then import this file (Import tab).
-- 3. Do NOT import this into an existing live website's database — use a new empty DB.
-- =============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- 1. Legacy synced users table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uid` VARCHAR(191) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_uid_unique` (`uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Approved Admin Accounts (Owner / Editor RBAC & hashed passwords)
CREATE TABLE IF NOT EXISTS `admin_accounts` (
  `id` VARCHAR(191) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `role` VARCHAR(32) NOT NULL DEFAULT 'editor',
  `status` VARCHAR(32) NOT NULL DEFAULT 'active',
  `password_hash` VARCHAR(255) NOT NULL,
  `password_salt` VARCHAR(255) NOT NULL,
  `must_change_password` TINYINT(1) NOT NULL DEFAULT 0,
  `token_version` INT NOT NULL DEFAULT 1,
  `last_login_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `admin_accounts_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Architectural Portfolio Projects
CREATE TABLE IF NOT EXISTS `projects` (
  `id` VARCHAR(191) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `location` VARCHAR(255) NOT NULL,
  `year` INT NOT NULL,
  `description` TEXT NOT NULL,
  `image_url` LONGTEXT NOT NULL,
  `gallery` JSON NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'In Progress',
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `last_edited` VARCHAR(100) NULL DEFAULT 'Just now',
  `edited_by` VARCHAR(255) NULL DEFAULT 'Admin',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `projects_category_idx` (`category`),
  KEY `projects_featured_idx` (`is_featured`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Career Job Postings
CREATE TABLE IF NOT EXISTS `jobs` (
  `id` VARCHAR(191) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `department` VARCHAR(128) NOT NULL,
  `location` VARCHAR(255) NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'Active',
  `posted_date` VARCHAR(100) NOT NULL,
  `description` TEXT NOT NULL,
  `requirements` JSON NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `jobs_status_idx` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Job Candidate Applications
CREATE TABLE IF NOT EXISTS `applications` (
  `id` VARCHAR(191) NOT NULL,
  `candidate_name` VARCHAR(255) NOT NULL,
  `position` VARCHAR(255) NOT NULL,
  `applied_date` VARCHAR(100) NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'New',
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(64) NULL DEFAULT '',
  `portfolio_url` VARCHAR(512) NULL DEFAULT '',
  `avatar_url` VARCHAR(1024) NULL DEFAULT NULL,
  `experience_summary` JSON NULL,
  `attachments` JSON NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `applications_status_idx` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Client Contact Inquiries
CREATE TABLE IF NOT EXISTS `contact_inquiries` (
  `id` VARCHAR(191) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(64) NULL DEFAULT '',
  `project_type` VARCHAR(128) NOT NULL,
  `message` TEXT NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'New',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `contact_inquiries_status_idx` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Studio Settings (singleton row id = 'default')
CREATE TABLE IF NOT EXISTS `studio_settings` (
  `id` VARCHAR(64) NOT NULL DEFAULT 'default',
  `profile` JSON NOT NULL,
  `team` JSON NOT NULL,
  `security` JSON NOT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
