import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { getAllProjects, getProjectById, createProject, updateProject, deleteProject } from "./src/db/projects.ts";
import { getAllJobs, createJob, updateJob, deleteJob } from "./src/db/jobs.ts";
import { getAllApplications, getApplicationById, createApplication, updateApplication, deleteApplication } from "./src/db/applications.ts";
import { getAllInquiries, createInquiry, updateInquiry, deleteInquiry } from "./src/db/inquiries.ts";
import { getSettings, updateSettings } from "./src/db/settings.ts";
import { getOrCreateUser } from "./src/db/users.ts";
import {
  getAllAdminAccounts,
  getAdminAccountByEmail,
  getAdminAccountById,
  countActiveOwners,
  createAdminAccount,
  updateAdminAccountMeta,
  updateAdminPassword,
  revokeAdminSessions,
  recordAdminLogin,
  deleteAdminAccount,
  toPublicAdminAccount,
} from "./src/db/adminAccounts.ts";
import { seedDatabaseIfEmpty } from "./src/db/seed.ts";
import { uploadToStorage, deleteFromStorage, getStorageStatus } from "./src/lib/blobStorage.ts";
import { sendInquiryNotification } from "./src/lib/mailService.ts";
import {
  normalizeEmail,
  isValidEmail,
  validatePasswordStrength,
  verifyPassword,
  signSessionToken,
  getEnvAllowedEmails,
  isEmailInEnvAllowlist,
  getBootstrapPasscode,
  isBootstrapPasscodeConfigured,
  safeEqualStrings,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
} from "./src/lib/authSecurity.ts";
import { requireAuth, requireRole, optionalAuth, type AuthRequest } from "./src/middleware/auth.ts";

const ALLOWED_IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);
const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"]);
const ALLOWED_RESUME_EXTS = new Set([".pdf", ".doc", ".docx", ".txt"]);

function sanitizeSafeUrl(url: unknown): string {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/uploads/")) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed;
    }
    return "";
  } catch {
    return "";
  }
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function resolveConfinedFile(baseDir: string, rawFilename: string): string | null {
  const baseName = path.basename(rawFilename || "");
  if (!baseName || baseName === "." || baseName === "..") return null;
  const root = path.resolve(baseDir);
  const resolved = path.resolve(root, baseName);
  if (!resolved.startsWith(root + path.sep)) return null;
  return resolved;
}

async function startServer() {
  const app = express();
  app.set("trust proxy", true);
  const PORT = Number(process.env.PORT) || 3000;

  // Support up to 25MB payloads for high-resolution architectural images & resumes
  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ extended: true, limit: "25mb" }));

  // Ensure local uploads & resumes storage directories exist
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  const resumesDir = path.resolve(uploadsDir, "resumes");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  if (!fs.existsSync(resumesDir)) {
    fs.mkdirSync(resumesDir, { recursive: true });
  }

  // Generate standard valid PDF buffer for sample architectural candidates
  const generateSamplePdf = (candidateName: string, role: string, details: string): Buffer => {
    const sanitize = (str: string) => str.replace(/[()\\]/g, "");
    const streamContent = `BT
/F1 18 Tf
50 720 Td
(NWA ARCHITECTS - CANDIDATE RESUME) Tj
/F1 14 Tf
0 -35 Td
(Applicant: ${sanitize(candidateName)}) Tj
/F1 11 Tf
0 -25 Td
(Role Applied: ${sanitize(role)}) Tj
0 -20 Td
(Persistent Storage: Cloud SQL / Storage Bucket Verified) Tj
0 -30 Td
(${sanitize(details)}) Tj
0 -20 Td
(Portfolio & Work Archive Verified via NWA Studio Core.) Tj
ET`;

    const streamLength = Buffer.byteLength(streamContent, "utf-8");

    let body = `%PDF-1.4\n`;
    const offsets: number[] = [];

    offsets.push(Buffer.byteLength(body, "utf-8"));
    body += `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
    offsets.push(Buffer.byteLength(body, "utf-8"));
    body += `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`;
    offsets.push(Buffer.byteLength(body, "utf-8"));
    body += `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n`;
    offsets.push(Buffer.byteLength(body, "utf-8"));
    body += `4 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`;
    offsets.push(Buffer.byteLength(body, "utf-8"));
    body += `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`;

    const startXref = Buffer.byteLength(body, "utf-8");
    body += `xref\n0 6\n0000000000 65535 f \n`;
    for (const off of offsets) {
      body += `${String(off).padStart(10, "0")} 00000 n \n`;
    }
    body += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF`;

    return Buffer.from(body, "utf-8");
  };

  // Seed sample PDF resumes
  const sampleResumes = [
    { name: "Resume_EThorne.pdf", candidate: "Elias Thorne", role: "Senior Design Architect", details: "10+ Yrs Architectural Practice • Foster & Partners Lead" },
    { name: "CoverLetter.pdf", candidate: "Elias Thorne", role: "Cover Letter & Intent", details: "Monolithic concrete facade focus & brutalist research" },
    { name: "S_Jenkins_CV.pdf", candidate: "Sarah Jenkins", role: "Structural Engineer", details: "Mass timber & long-span steel engineering • Arup Senior" },
    { name: "Marcus_Chen_Portfolio.pdf", candidate: "Marcus Chen", role: "Associate Architect", details: "Parametric facade modeling & computational design" },
    { name: "Sample_Architectural_CV.pdf", candidate: "NWA Applicant", role: "Architecture & Design", details: "Studio Portfolio, Credentials, and Academic Accreditations" },
  ];

  for (const item of sampleResumes) {
    const targetPath = path.join(resumesDir, item.name);
    if (!fs.existsSync(targetPath)) {
      try {
        fs.writeFileSync(targetPath, generateSamplePdf(item.candidate, item.role, item.details));
      } catch (err) {
        console.warn(`Could not write sample resume ${item.name}:`, err);
      }
    }
  }

  // Block public static access to candidate resumes — must go through authenticated Owner endpoints
  app.use("/uploads/resumes", (_req, res) => {
    return res.status(403).json({ error: "Access to candidate resumes requires Owner sign-in." });
  });

  // Serve only public project image assets statically from /uploads
  app.use("/uploads", (req, res, next) => {
    const ext = path.extname(req.path || "").toLowerCase();
    if (!ALLOWED_IMAGE_EXTS.has(ext)) {
      return res.status(403).json({ error: "File type not publicly served." });
    }
    next();
  }, express.static(uploadsDir, { maxAge: "1d" }));

  // Owner-only private resume download endpoint
  app.get("/api/resumes/download/:filename", requireRole("owner"), (req, res) => {
    const resumePath = resolveConfinedFile(resumesDir, req.params.filename);
    if (!resumePath || !fs.existsSync(resumePath)) {
      return res.status(404).json({ error: "Document not found in storage bucket." });
    }
    return res.download(resumePath, path.basename(resumePath));
  });

  // Owner-only private resume inline view endpoint
  app.get("/api/resumes/view/:filename", requireRole("owner"), (req, res) => {
    const resumePath = resolveConfinedFile(resumesDir, req.params.filename);
    if (!resumePath || !fs.existsSync(resumePath)) {
      return res.status(404).json({ error: "Document not found in storage bucket." });
    }
    const ext = path.extname(resumePath).toLowerCase();
    const contentType =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".doc"
        ? "application/msword"
        : ext === ".docx"
        ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        : "text/plain; charset=utf-8";
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `inline; filename="${path.basename(resumePath)}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.sendFile(resumePath);
  });

  // Seed initial dataset if tables are empty
  await seedDatabaseIfEmpty();

  // =========================================================================
  // HEALTH & STORAGE STATUS
  // =========================================================================

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "NWA Architects Studio API",
    });
  });

  app.get("/api/storage/status", requireRole("owner"), (_req, res) => {
    res.json(getStorageStatus());
  });

  // Storage deletion: Owners can delete any file; Editors can only delete project images
  app.post("/api/storage/delete", requireRole("owner", "editor"), async (req: AuthRequest, res) => {
    try {
      const { url } = req.body;
      if (!url || typeof url !== "string") {
        return res.status(400).json({ error: "Missing or invalid file URL to delete." });
      }
      const allowResumes = req.adminUser?.role === "owner";
      const deleted = await deleteFromStorage(url, { allowResumes });
      res.json({ success: true, deleted, url });
    } catch (error: any) {
      console.error("POST /api/storage/delete error:", error);
      res.status(500).json({ error: "Failed to delete file from storage." });
    }
  });

  // Public Resume Upload Endpoint (strict document allowlist for job applicants)
  app.post("/api/upload/resume", async (req, res) => {
    try {
      const { filename, dataUrl, base64, fileType } = req.body;
      const rawData: string = dataUrl || base64;
      if (!rawData || typeof rawData !== "string") {
        return res.status(400).json({ error: "Missing document data." });
      }

      let detectedMime = "";
      let buffer: Buffer;

      const mimeMatch = rawData.match(/^data:([A-Za-z0-9\-\+\/\.]+);base64,(.+)$/);
      if (mimeMatch) {
        detectedMime = mimeMatch[1].toLowerCase();
        buffer = Buffer.from(mimeMatch[2], "base64");
      } else {
        buffer = Buffer.from(rawData, "base64");
      }

      if (buffer.length === 0 || buffer.length > 15 * 1024 * 1024) {
        return res.status(400).json({ error: "Resume file must be between 1 byte and 15MB." });
      }

      const originalName = typeof filename === "string" && filename.trim() ? filename.trim() : "candidate-resume.pdf";
      const ext = path.extname(originalName).toLowerCase();
      if (!ALLOWED_RESUME_EXTS.has(ext)) {
        return res.status(400).json({ error: "Only PDF, DOC, DOCX, or TXT files are accepted for resumes." });
      }

      const uploadResult = await uploadToStorage({
        buffer,
        filename: originalName,
        category: "resume",
        mimeType: detectedMime || fileType,
        localFallbackDir: resumesDir,
      });

      res.status(201).json({
        success: true,
        url: uploadResult.url,
        filename: uploadResult.filename,
        originalName: uploadResult.originalName,
        type: uploadResult.type,
        mimeType: uploadResult.mimeType,
        size: uploadResult.size,
        sizeFormatted: uploadResult.sizeFormatted,
        uploadedAt: uploadResult.uploadedAt,
      });
    } catch (error: any) {
      console.error("POST /api/upload/resume error:", error);
      res.status(500).json({ error: "Failed to store resume document." });
    }
  });

  // Protected Project Image Upload Endpoint (Owner & Editor only; blocks SVG/executable uploads)
  app.post(["/api/upload", "/api/upload/image"], requireRole("owner", "editor"), async (req, res) => {
    try {
      const { filename, dataUrl, base64, fileType } = req.body;
      const rawData: string = dataUrl || base64;
      if (!rawData || typeof rawData !== "string") {
        return res.status(400).json({ error: "Missing image data." });
      }

      let detectedMime = "";
      let buffer: Buffer;

      const mimeMatch = rawData.match(/^data:([A-Za-z0-9\-\+\/\.]+);base64,(.+)$/);
      if (mimeMatch) {
        detectedMime = mimeMatch[1].toLowerCase();
        buffer = Buffer.from(mimeMatch[2], "base64");
      } else {
        buffer = Buffer.from(rawData, "base64");
      }

      if (buffer.length === 0 || buffer.length > 20 * 1024 * 1024) {
        return res.status(400).json({ error: "Image must be between 1 byte and 20MB." });
      }

      const originalName = typeof filename === "string" && filename.trim() ? filename.trim() : "architectural-image.jpg";
      const ext = path.extname(originalName).toLowerCase();
      if (!ALLOWED_IMAGE_EXTS.has(ext)) {
        return res.status(400).json({ error: "Only PNG, JPG, JPEG, WEBP, or GIF images are allowed." });
      }
      if (detectedMime && !ALLOWED_IMAGE_MIMES.has(detectedMime)) {
        return res.status(400).json({ error: "Unsupported image MIME type." });
      }

      const projectsUploadDir = path.resolve(uploadsDir, "projects");
      if (!fs.existsSync(projectsUploadDir)) {
        fs.mkdirSync(projectsUploadDir, { recursive: true });
      }

      const uploadResult = await uploadToStorage({
        buffer,
        filename: originalName,
        category: "project",
        mimeType: detectedMime || fileType,
        localFallbackDir: projectsUploadDir,
      });

      res.status(201).json({
        success: true,
        url: uploadResult.url,
        filename: uploadResult.filename,
        originalName: uploadResult.originalName,
        type: uploadResult.type,
        mimeType: uploadResult.mimeType,
        size: uploadResult.size,
        sizeFormatted: uploadResult.sizeFormatted,
        uploadedAt: uploadResult.uploadedAt,
      });
    } catch (error: any) {
      console.error("POST /api/upload error:", error);
      res.status(500).json({ error: "Failed to store project image." });
    }
  });

  // =========================================================================
  // AUTHENTICATION & SETUP ROUTES
  // =========================================================================

  // Check if initial first-run Owner setup is needed
  app.get("/api/auth/setup-status", async (_req, res) => {
    try {
      const ownerCount = await countActiveOwners();
      res.json({
        needsSetup: ownerCount === 0,
        requiresBootstrapPasscode: isBootstrapPasscodeConfigured(),
        envAllowlistConfigured: getEnvAllowedEmails().length > 0,
      });
    } catch (error: any) {
      console.error("GET /api/auth/setup-status error:", error);
      res.status(500).json({ error: "Unable to check studio setup status." });
    }
  });

  // One-time initial Owner account claim/setup (permanently locks once an active Owner exists)
  app.post("/api/auth/setup", async (req, res) => {
    try {
      const rateKey = `setup:${getClientIp(req)}`;
      const rl = checkRateLimit(rateKey);
      if (!rl.allowed) {
        return res.status(429).json({
          error: `Too many setup attempts. Please wait ${rl.retryAfterSec} seconds.`,
        });
      }

      const ownerCount = await countActiveOwners();
      if (ownerCount > 0) {
        return res.status(403).json({
          error: "Initial studio setup has already been completed. Please sign in normally.",
        });
      }

      const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
      const email = normalizeEmail(req.body.email);
      const password = typeof req.body.password === "string" ? req.body.password : "";
      const bootstrapPasscode = typeof req.body.bootstrapPasscode === "string" ? req.body.bootstrapPasscode.trim() : "";

      if (isBootstrapPasscodeConfigured()) {
        if (!bootstrapPasscode || !safeEqualStrings(bootstrapPasscode, getBootstrapPasscode())) {
          recordFailedAttempt(rateKey);
          return res.status(403).json({ error: "Invalid setup passcode." });
        }
      }

      if (!name || name.length < 2) {
        return res.status(400).json({ error: "Please enter the Owner's full name." });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }

      const envList = getEnvAllowedEmails();
      if (envList.length > 0 && !envList.includes(email)) {
        recordFailedAttempt(rateKey);
        return res.status(403).json({
          error: "This email is not included in the server's approved owner allowlist.",
        });
      }

      const pwError = validatePasswordStrength(password);
      if (pwError) {
        return res.status(400).json({ error: pwError });
      }

      const existing = await getAdminAccountByEmail(email);
      let ownerAccount;
      if (existing) {
        // Guard against race: re-verify right before updating
        if ((await countActiveOwners()) > 0) {
          return res.status(403).json({ error: "Setup has already been completed." });
        }
        await updateAdminAccountMeta(existing.id, { name, role: "owner", status: "active" });
        ownerAccount = await updateAdminPassword(existing.id, password, false);
      } else {
        ownerAccount = await createAdminAccount({
          email,
          name,
          role: "owner",
          password,
          status: "active",
          mustChangePassword: false,
        });
      }

      if (!ownerAccount) {
        return res.status(500).json({ error: "Failed to initialize owner account." });
      }

      clearFailedAttempts(rateKey);
      await recordAdminLogin(ownerAccount.id);

      const token = signSessionToken({
        id: ownerAccount.id,
        email: ownerAccount.email,
        role: "owner",
        tokenVersion: ownerAccount.tokenVersion,
      });

      res.status(201).json({
        success: true,
        token,
        user: {
          id: ownerAccount.id,
          name: ownerAccount.name,
          email: ownerAccount.email,
          role: "owner",
          mustChangePassword: false,
        },
      });
    } catch (error: any) {
      console.error("POST /api/auth/setup error:", error);
      res.status(500).json({ error: "Failed to complete owner setup." });
    }
  });

  // Strict Email + Individual Hashed Password Login Route
  app.post("/api/auth/login", async (req, res) => {
    try {
      const email = normalizeEmail(req.body.email);
      const password = typeof req.body.password === "string" ? req.body.password : "";

      if (!email || !password) {
        return res.status(400).json({ error: "Please provide both your approved email and password." });
      }

      const ip = getClientIp(req);
      const rateKey = `login:${ip}:${email}`;
      const ipRateKey = `login-ip:${ip}`;

      const rlEmail = checkRateLimit(rateKey);
      const rlIp = checkRateLimit(ipRateKey);
      if (!rlEmail.allowed || !rlIp.allowed) {
        const wait = Math.max(rlEmail.retryAfterSec, rlIp.retryAfterSec);
        return res.status(429).json({
          error: `Too many failed sign-in attempts. Please wait ${wait} seconds before trying again.`,
        });
      }

      const account = await getAdminAccountByEmail(email);

      if (!account || account.status !== "active") {
        // Perform dummy scrypt work to reduce timing discrepancies
        verifyPassword(password, "0".repeat(128), "0".repeat(32));
        recordFailedAttempt(rateKey);
        recordFailedAttempt(ipRateKey);
        return res.status(401).json({
          error: "Invalid email or password. Access is restricted to approved studio accounts.",
        });
      }

      const passwordMatches = verifyPassword(password, account.passwordHash, account.passwordSalt);
      if (!passwordMatches) {
        recordFailedAttempt(rateKey);
        recordFailedAttempt(ipRateKey);
        return res.status(401).json({
          error: "Invalid email or password. Access is restricted to approved studio accounts.",
        });
      }

      clearFailedAttempts(rateKey);
      await recordAdminLogin(account.id);

      const role = account.role === "owner" ? "owner" : "editor";
      const token = signSessionToken({
        id: account.id,
        email: account.email,
        role,
        tokenVersion: account.tokenVersion,
      });

      return res.json({
        success: true,
        token,
        user: {
          id: account.id,
          name: account.name,
          email: account.email,
          role,
          mustChangePassword: Boolean(account.mustChangePassword),
        },
      });
    } catch (error: any) {
      console.error("POST /api/auth/login error:", error);
      res.status(500).json({ error: "Authentication service error. Please try again." });
    }
  });

  // Return currently authenticated session user
  app.get("/api/auth/me", requireAuth, (req: AuthRequest, res) => {
    res.json({
      success: true,
      user: {
        id: req.adminUser!.id,
        name: req.adminUser!.name,
        email: req.adminUser!.email,
        role: req.adminUser!.role,
        mustChangePassword: req.adminUser!.mustChangePassword,
      },
    });
  });

  // Sign out & immediately revoke current user's active tokens
  app.post("/api/auth/logout", requireAuth, async (req: AuthRequest, res) => {
    try {
      await revokeAdminSessions(req.adminUser!.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error("POST /api/auth/logout error:", error);
      res.status(500).json({ error: "Unable to complete sign out." });
    }
  });

  // Self-service password change for any signed-in admin
  app.post("/api/auth/change-password", requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
      const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Current password and new password are required." });
      }

      const pwError = validatePasswordStrength(newPassword);
      if (pwError) {
        return res.status(400).json({ error: pwError });
      }

      const account = await getAdminAccountById(req.adminUser!.id);
      if (!account) {
        return res.status(404).json({ error: "Account not found." });
      }

      if (!verifyPassword(currentPassword, account.passwordHash, account.passwordSalt)) {
        return res.status(401).json({ error: "Current password is incorrect." });
      }

      const updated = await updateAdminPassword(account.id, newPassword, false);
      if (!updated) {
        return res.status(500).json({ error: "Failed to update password." });
      }

      const role = updated.role === "owner" ? "owner" : "editor";
      const newToken = signSessionToken({
        id: updated.id,
        email: updated.email,
        role,
        tokenVersion: updated.tokenVersion,
      });

      res.json({
        success: true,
        token: newToken,
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role,
          mustChangePassword: false,
        },
      });
    } catch (error: any) {
      console.error("POST /api/auth/change-password error:", error);
      res.status(500).json({ error: "Failed to change password." });
    }
  });

  // Legacy Firebase user sync locked strictly to authenticated Owner
  app.post("/api/auth/sync", requireRole("owner"), async (req, res) => {
    try {
      const { uid, email } = req.body;
      if (!uid || !email) {
        return res.status(400).json({ error: "Missing uid or email" });
      }
      const user = await getOrCreateUser(String(uid), normalizeEmail(email));
      res.json({ success: true, user });
    } catch (error: any) {
      console.error("Auth sync error:", error);
      res.status(500).json({ error: "Failed to sync user." });
    }
  });

  // =========================================================================
  // OWNER-ONLY APPROVED EMAIL / ADMIN ACCOUNT MANAGEMENT
  // =========================================================================

  app.get("/api/admin/accounts", requireRole("owner"), async (_req, res) => {
    try {
      const accounts = await getAllAdminAccounts();
      const envAllowedEmails = getEnvAllowedEmails();
      res.json({ accounts, envAllowedEmails });
    } catch (error: any) {
      console.error("GET /api/admin/accounts error:", error);
      res.status(500).json({ error: "Failed to load approved admin accounts." });
    }
  });

  app.post("/api/admin/accounts", requireRole("owner"), async (req, res) => {
    try {
      const email = normalizeEmail(req.body.email);
      const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
      const role = req.body.role === "owner" ? "owner" : "editor";
      const password = typeof req.body.password === "string" ? req.body.password : "";

      if (!name || name.length < 2) {
        return res.status(400).json({ error: "Please provide a display name (min 2 characters)." });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: "Please provide a valid email address." });
      }
      const pwError = validatePasswordStrength(password);
      if (pwError) {
        return res.status(400).json({ error: pwError });
      }

      const existing = await getAdminAccountByEmail(email);
      if (existing) {
        return res.status(409).json({ error: "An approved account with this email already exists." });
      }

      const created = await createAdminAccount({
        email,
        name,
        role,
        password,
        status: "active",
        mustChangePassword: true,
      });

      res.status(201).json({
        success: true,
        account: toPublicAdminAccount(created),
      });
    } catch (error: any) {
      console.error("POST /api/admin/accounts error:", error);
      res.status(500).json({ error: "Failed to add approved admin email." });
    }
  });

  app.put("/api/admin/accounts/:id", requireRole("owner"), async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const target = await getAdminAccountById(id);
      if (!target) {
        return res.status(404).json({ error: "Admin account not found." });
      }

      const nextRole =
        req.body.role === "owner" || req.body.role === "editor"
          ? req.body.role
          : (target.role === "owner" ? "owner" : "editor");
      const nextStatus =
        req.body.status === "active" || req.body.status === "disabled"
          ? req.body.status
          : (target.status === "disabled" ? "disabled" : "active");
      const nextName = typeof req.body.name === "string" && req.body.name.trim() ? req.body.name.trim() : target.name;

      const isCurrentlyActiveOwner = target.role === "owner" && target.status === "active";
      const willRemainActiveOwner = nextRole === "owner" && nextStatus === "active";

      if (isCurrentlyActiveOwner && !willRemainActiveOwner) {
        const activeOwners = await countActiveOwners();
        if (activeOwners <= 1) {
          return res.status(400).json({
            error: "Cannot disable or demote the last remaining active Owner account.",
          });
        }
      }

      const updated = await updateAdminAccountMeta(id, {
        name: nextName,
        role: nextRole,
        status: nextStatus,
      });

      if (!updated) {
        return res.status(404).json({ error: "Admin account not found." });
      }

      res.json({
        success: true,
        account: toPublicAdminAccount(updated),
      });
    } catch (error: any) {
      console.error(`PUT /api/admin/accounts/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to update admin account." });
    }
  });

  app.post("/api/admin/accounts/:id/reset-password", requireRole("owner"), async (req, res) => {
    try {
      const { id } = req.params;
      const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";
      const pwError = validatePasswordStrength(newPassword);
      if (pwError) {
        return res.status(400).json({ error: pwError });
      }

      const updated = await updateAdminPassword(id, newPassword, true);
      if (!updated) {
        return res.status(404).json({ error: "Admin account not found." });
      }

      res.json({
        success: true,
        account: toPublicAdminAccount(updated),
      });
    } catch (error: any) {
      console.error(`POST /api/admin/accounts/${req.params.id}/reset-password error:`, error);
      res.status(500).json({ error: "Failed to reset password." });
    }
  });

  app.delete("/api/admin/accounts/:id", requireRole("owner"), async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const target = await getAdminAccountById(id);
      if (!target) {
        return res.status(404).json({ error: "Admin account not found." });
      }
      if (target.id === req.adminUser!.id) {
        return res.status(400).json({ error: "You cannot remove your own currently signed-in account." });
      }
      if (target.role === "owner" && target.status === "active") {
        const activeOwners = await countActiveOwners();
        if (activeOwners <= 1) {
          return res.status(400).json({ error: "Cannot remove the last remaining active Owner account." });
        }
      }

      await deleteAdminAccount(id);
      res.json({ success: true, id });
    } catch (error: any) {
      console.error(`DELETE /api/admin/accounts/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to remove admin account." });
    }
  });

  // =========================================================================
  // PROJECTS API (Public Read / Editor & Owner Write)
  // =========================================================================

  app.get("/api/projects", async (_req, res) => {
    try {
      const projectsList = await getAllProjects();
      res.json(projectsList);
    } catch (error: any) {
      console.error("GET /api/projects error:", error);
      res.status(500).json({ error: "Failed to fetch projects." });
    }
  });

  app.post("/api/projects", requireRole("owner", "editor"), async (req: AuthRequest, res) => {
    try {
      const rawGallery: unknown[] = Array.isArray(req.body.gallery) ? req.body.gallery : [];
      const cleanGallery = rawGallery.map(sanitizeSafeUrl).filter(Boolean).slice(0, 6);
      const cleanCover = sanitizeSafeUrl(req.body.imageUrl) || cleanGallery[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80";
      const finalGallery = cleanGallery.length > 0 ? cleanGallery : [cleanCover];

      const newProject = await createProject({
        title: String(req.body.title || "Untitled Project").trim(),
        category: req.body.category || "Residential",
        location: String(req.body.location || "Pune, India").trim(),
        year: Number(req.body.year) || new Date().getFullYear(),
        description: String(req.body.description || "").trim(),
        imageUrl: cleanCover,
        gallery: finalGallery,
        status: req.body.status || "In Progress",
        isFeatured: Boolean(req.body.isFeatured),
        editedBy: req.adminUser?.name || "Admin",
      });
      res.status(201).json(newProject);
    } catch (error: any) {
      console.error("POST /api/projects error:", error);
      res.status(500).json({ error: "Failed to create project." });
    }
  });

  app.put("/api/projects/:id", requireRole("owner", "editor"), async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const updates: Record<string, any> = {
        ...req.body,
        editedBy: req.adminUser?.name || "Admin",
      };
      if (updates.imageUrl !== undefined) {
        const sanitized = sanitizeSafeUrl(updates.imageUrl);
        if (sanitized) updates.imageUrl = sanitized;
        else delete updates.imageUrl;
      }
      if (Array.isArray(updates.gallery)) {
        updates.gallery = updates.gallery.map(sanitizeSafeUrl).filter(Boolean).slice(0, 6);
      }

      const updated = await updateProject(id, updates);
      if (updated) {
        res.json(updated);
      } else {
        res.status(404).json({ error: "Project not found" });
      }
    } catch (error: any) {
      console.error(`PUT /api/projects/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to update project." });
    }
  });

  app.delete("/api/projects/:id", requireRole("owner", "editor"), async (req, res) => {
    try {
      const { id } = req.params;
      const project = await getProjectById(id);
      const success = await deleteProject(id);
      if (success) {
        if (project?.imageUrl) {
          await deleteFromStorage(project.imageUrl, { allowResumes: false });
        }
        if (project?.gallery && Array.isArray(project.gallery)) {
          for (const imgUrl of project.gallery) {
            if (imgUrl && imgUrl !== project.imageUrl) {
              await deleteFromStorage(imgUrl, { allowResumes: false });
            }
          }
        }
        res.json({ success: true, id });
      } else {
        res.status(404).json({ error: "Project not found" });
      }
    } catch (error: any) {
      console.error(`DELETE /api/projects/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to delete project." });
    }
  });

  // =========================================================================
  // JOB POSTINGS API (Public Active Read / Editor & Owner Full CRUD)
  // =========================================================================

  app.get("/api/jobs", optionalAuth, async (req: AuthRequest, res) => {
    try {
      const jobsList = await getAllJobs();
      if (!req.adminUser) {
        return res.json(jobsList.filter((j) => j.status === "Active"));
      }
      res.json(jobsList);
    } catch (error: any) {
      console.error("GET /api/jobs error:", error);
      res.status(500).json({ error: "Failed to fetch jobs." });
    }
  });

  app.post("/api/jobs", requireRole("owner", "editor"), async (req, res) => {
    try {
      const newJob = await createJob({
        title: String(req.body.title || "New Role").trim(),
        department: req.body.department || "Design",
        location: String(req.body.location || "Pune, India").trim(),
        status: req.body.status || "Active",
        postedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
        description: String(req.body.description || "").trim(),
        requirements: Array.isArray(req.body.requirements) ? req.body.requirements : [],
      });
      res.status(201).json(newJob);
    } catch (error: any) {
      console.error("POST /api/jobs error:", error);
      res.status(500).json({ error: "Failed to create job." });
    }
  });

  app.put("/api/jobs/:id", requireRole("owner", "editor"), async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await updateJob(id, req.body);
      if (updated) {
        res.json(updated);
      } else {
        res.status(404).json({ error: "Job posting not found" });
      }
    } catch (error: any) {
      console.error(`PUT /api/jobs/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to update job." });
    }
  });

  app.delete("/api/jobs/:id", requireRole("owner", "editor"), async (req, res) => {
    try {
      const { id } = req.params;
      const success = await deleteJob(id);
      if (success) {
        res.json({ success: true, id });
      } else {
        res.status(404).json({ error: "Job not found" });
      }
    } catch (error: any) {
      console.error(`DELETE /api/jobs/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to delete job." });
    }
  });

  // =========================================================================
  // APPLICATIONS API (Public Submit / Owner-Only Read, Update & Delete)
  // =========================================================================

  app.get("/api/applications", requireRole("owner"), async (_req, res) => {
    try {
      const appsList = await getAllApplications();
      res.json(appsList);
    } catch (error: any) {
      console.error("GET /api/applications error:", error);
      res.status(500).json({ error: "Failed to fetch applications." });
    }
  });

  app.post("/api/applications", async (req, res) => {
    try {
      const candidateName = typeof req.body.candidateName === "string" ? req.body.candidateName.trim() : "";
      const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
      const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : (typeof req.body.mobile === "string" ? req.body.mobile.trim() : "");
      const position = typeof req.body.position === "string" ? req.body.position.trim() : "Applicant";
      const portfolioUrl = typeof req.body.portfolioUrl === "string" ? req.body.portfolioUrl.trim() : "";
      const coverLetter = typeof req.body.coverLetter === "string" ? req.body.coverLetter.trim() : "";

      if (!candidateName || candidateName.length < 2) {
        return res.status(400).json({ error: "Valid candidate name is required (min 2 characters)" });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: "Valid email address is required" });
      }

      if (phone) {
        const cleanPhone = phone.replace(/[\s\-()+]/g, "");
        if (cleanPhone.length < 7 || cleanPhone.length > 15 || !/^\+?[0-9\s\-()]+$/.test(phone)) {
          return res.status(400).json({ error: "Valid mobile number is required (7–15 digits)" });
        }
      }

      const rawAttachments = Array.isArray(req.body.attachments) ? req.body.attachments : [];
      const sanitizedAttachments = rawAttachments
        .map((att: any) => {
          const safeUrl = sanitizeSafeUrl(att?.url);
          if (!safeUrl) return null;
          return {
            name: String(att?.name || "Resume.pdf").slice(0, 120),
            url: safeUrl,
            type: String(att?.type || "PDF Document").slice(0, 60),
            size: typeof att?.size === "string" ? att.size.slice(0, 30) : undefined,
            storageType: "bucket" as const,
            uploadedAt: new Date().toISOString(),
          };
        })
        .filter(Boolean);

      if (sanitizedAttachments.length === 0) {
        const safeResumeUrl = sanitizeSafeUrl(req.body.resumeUrl);
        sanitizedAttachments.push({
          name: String(req.body.resumeName || "Resume.pdf").slice(0, 120),
          url: safeResumeUrl || "/uploads/resumes/Sample_Architectural_CV.pdf",
          type: String(req.body.resumeType || "PDF Document").slice(0, 60),
          size: typeof req.body.resumeSize === "string" ? req.body.resumeSize.slice(0, 30) : "1.2 MB",
          storageType: "bucket" as const,
          uploadedAt: new Date().toISOString(),
        });
      }

      const newApp = await createApplication({
        candidateName,
        position,
        appliedDate: new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
        status: "New",
        email,
        phone,
        portfolioUrl,
        avatarUrl: undefined,
        experienceSummary: Array.isArray(req.body.experienceSummary) ? req.body.experienceSummary : [],
        attachments: sanitizedAttachments as any,
        notes: coverLetter ? `Cover Letter: ${coverLetter}` : "",
      });

      res.status(201).json({ success: true, id: newApp.id });
    } catch (error: any) {
      console.error("POST /api/applications error:", error);
      res.status(500).json({ error: "Failed to submit application." });
    }
  });

  app.put("/api/applications/:id", requireRole("owner"), async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await updateApplication(id, req.body);
      if (updated) {
        res.json(updated);
      } else {
        res.status(404).json({ error: "Application not found" });
      }
    } catch (error: any) {
      console.error(`PUT /api/applications/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to update application." });
    }
  });

  app.delete("/api/applications/:id", requireRole("owner"), async (req, res) => {
    try {
      const { id } = req.params;
      const appRecord = await getApplicationById(id);
      const success = await deleteApplication(id);
      if (success) {
        if (appRecord?.attachments && Array.isArray(appRecord.attachments)) {
          for (const att of appRecord.attachments) {
            if (att.url) {
              await deleteFromStorage(att.url, { allowResumes: true });
            }
          }
        }
        if (appRecord?.avatarUrl) {
          await deleteFromStorage(appRecord.avatarUrl, { allowResumes: false });
        }
        res.json({ success: true, id });
      } else {
        res.status(404).json({ error: "Application not found" });
      }
    } catch (error: any) {
      console.error(`DELETE /api/applications/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to delete application." });
    }
  });

  // =========================================================================
  // CONTACT INQUIRIES API (Public Submit / Owner-Only Read, Update & Delete)
  // =========================================================================

  app.get("/api/inquiries", requireRole("owner"), async (_req, res) => {
    try {
      const inquiriesList = await getAllInquiries();
      res.json(inquiriesList);
    } catch (error: any) {
      console.error("GET /api/inquiries error:", error);
      res.status(500).json({ error: "Failed to fetch inquiries." });
    }
  });

  app.post("/api/inquiries", async (req, res) => {
    try {
      const name = String(req.body.name || "").trim();
      const email = String(req.body.email || "").trim();
      const phone = String(req.body.phone || req.body.mobile || "").trim();
      const projectType = String(req.body.projectType || "").trim();
      const message = String(req.body.message || "").trim();

      if (!name) {
        return res.status(400).json({ error: "Full Name is required" });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: "A valid email address is required" });
      }
      if (!phone) {
        return res.status(400).json({ error: "Mobile number is required" });
      }
      if (!projectType) {
        return res.status(400).json({ error: "Project type selection is required" });
      }
      if (!message || message.length < 5) {
        return res.status(400).json({ error: "Message must be at least 5 characters long" });
      }

      const newInquiry = await createInquiry({
        name,
        email,
        phone,
        projectType,
        message,
      });

      // Dispatch automated notification email to nwa.architects2002@gmail.com
      try {
        await sendInquiryNotification({
          id: newInquiry.id,
          name,
          email,
          phone,
          projectType,
          message,
        });
      } catch (mailErr) {
        console.error("Non-fatal mail notification error:", mailErr);
      }

      res.status(201).json({ success: true, id: newInquiry.id });
    } catch (error: any) {
      console.error("POST /api/inquiries error:", error);
      res.status(500).json({ error: "Failed to submit inquiry." });
    }
  });

  app.put("/api/inquiries/:id", requireRole("owner"), async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await updateInquiry(id, req.body);
      if (updated) {
        res.json(updated);
      } else {
        res.status(404).json({ error: "Inquiry not found" });
      }
    } catch (error: any) {
      console.error(`PUT /api/inquiries/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to update inquiry." });
    }
  });

  app.delete("/api/inquiries/:id", requireRole("owner"), async (req, res) => {
    try {
      const { id } = req.params;
      const success = await deleteInquiry(id);
      if (success) {
        res.json({ success: true, id });
      } else {
        res.status(404).json({ error: "Inquiry not found" });
      }
    } catch (error: any) {
      console.error(`DELETE /api/inquiries/${req.params.id} error:`, error);
      res.status(500).json({ error: "Failed to delete inquiry." });
    }
  });

  // =========================================================================
  // STUDIO SETTINGS API (Owner-Only)
  // =========================================================================

  app.get("/api/settings", requireRole("owner"), async (_req, res) => {
    try {
      const studioSettingsData = await getSettings();
      res.json(studioSettingsData);
    } catch (error: any) {
      console.error("GET /api/settings error:", error);
      res.status(500).json({ error: "Failed to fetch settings." });
    }
  });

  app.put("/api/settings", requireRole("owner"), async (req, res) => {
    try {
      const updatedSettings = await updateSettings(req.body);
      res.json(updatedSettings);
    } catch (error: any) {
      console.error("PUT /api/settings error:", error);
      res.status(500).json({ error: "Failed to update settings." });
    }
  });

  // Vite middleware or Static Server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`NWA Architects Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
