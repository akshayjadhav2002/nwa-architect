export interface Project {
  id: string;
  title: string;
  category: 'Residential' | 'Commercial' | 'Cultural' | 'Institutional' | 'Urban Planning' | 'Healthcare' | 'Office';
  location: string;
  year: number;
  description: string;
  imageUrl: string;
  gallery?: string[];
  status: 'In Progress' | 'Concept Phase' | 'Completed';
  isFeatured?: boolean;
  lastEdited?: string;
  editedBy?: string;
}

export interface JobPosting {
  id: string;
  title: string;
  department: 'Design' | 'Architecture' | 'Interior Design' | 'Interiors' | 'Management' | 'Engineering';
  location: string;
  status: 'Active' | 'Draft' | 'Archived';
  postedDate: string;
  description?: string;
  requirements?: string[];
}

export interface Application {
  id: string;
  candidateName: string;
  position: string;
  appliedDate: string;
  status: 'Reviewing' | 'New' | 'Rejected' | 'Interview' | 'Hired';
  email: string;
  phone?: string;
  portfolioUrl: string;
  avatarUrl?: string;
  experienceSummary: Array<{
    role: string;
    company: string;
    period: string;
    description?: string;
  }>;
  attachments: Array<{
    name: string;
    url: string;
    type: string;
    size?: string;
    storageType?: 'bucket' | 'local' | 'cloud_sql';
    uploadedAt?: string;
  }>;
  notes: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  projectType: string;
  message: string;
  status: 'New' | 'Contacted';
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  status: 'Active' | 'Pending' | 'Inactive';
  initials: string;
  email?: string;
}

export interface StudioProfile {
  name: string;
  logoUrl?: string;
  registrationNumber: string;
  hqAddress: string;
  contactEmail: string;
  phoneNumber: string;
}

export interface StudioSettings {
  profile: StudioProfile;
  team: TeamMember[];
  security: {
    twoFactorEnabled: boolean;
  };
}

export type AdminRole = 'owner' | 'editor';

export interface AdminAccount {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  lastLoginAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  inEnvAllowlist?: boolean;
}

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  mustChangePassword?: boolean;
}
