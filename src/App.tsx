import React, { useState, useEffect, useCallback } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { Project, JobPosting, Application, StudioSettings, ContactInquiry, AuthenticatedAdmin } from './types';
import { TopNavBar } from './components/TopNavBar';
import { SideNavBar, AdminView } from './components/SideNavBar';
import { Footer } from './components/Footer';
import { AdminLoginModal } from './components/AdminLoginModal';
import { ScrollProgressBeam } from './components/ArchitecturalGraphics';

// Views
import { PortfolioView } from './views/PortfolioView';
import { AboutView } from './views/AboutView';
import { CareersView } from './views/CareersView';
import { ContactView } from './views/ContactView';

// Admin Views
import { AdminDashboard } from './views/admin/AdminDashboard';
import { AdminProjects } from './views/admin/AdminProjects';
import { AdminJobs } from './views/admin/AdminJobs';
import { AdminApplications } from './views/admin/AdminApplications';
import { AdminInquiries } from './views/admin/AdminInquiries';
import { AdminSettings } from './views/admin/AdminSettings';

type PublicTab = 'portfolio' | 'about' | 'studio' | 'careers' | 'contact';

const DEFAULT_SETTINGS: StudioSettings = {
  profile: {
    name: "NWA Architects",
    registrationNumber: "AIA-49281-NY",
    hqAddress: "Nilesh Waman & Associates Flat no. 3, 76-Shrushti Prabhat, Kashinath Shastri Abhyankar path, lane no.-15, near symbiosis School, Prabhat road, pune-411004",
    contactEmail: "nwa.architects2002@gmail.com",
    phoneNumber: "+91 9850601673",
  },
  team: [],
  security: {
    twoFactorEnabled: false,
  },
};

export function App() {
  const [activeTab, setActiveTab] = useState<PublicTab>('portfolio');
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [adminView, setAdminView] = useState<AdminView>('dashboard');

  // Authentication State — strictly in React memory (never persisted to browser storage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthenticatedAdmin | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const isAuthenticated = Boolean(authToken && currentUser);
  const isOwner = currentUser?.role === 'owner';

  // Application Data State
  const [projects, setProjects] = useState<Project[]>([]);
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);

  // Selected Job Filter for Applications view
  const [selectedJobFilter, setSelectedJobFilter] = useState<string | null>(null);

  // Clear any legacy sessionStorage auth keys on mount
  useEffect(() => {
    try {
      sessionStorage.removeItem('nwa_admin_auth');
      sessionStorage.removeItem('nwa_admin_user_name');
      sessionStorage.removeItem('nwa_admin_user_email');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const clearSessionState = useCallback((notice?: string) => {
    setAuthToken(null);
    setCurrentUser(null);
    setApplications([]);
    setInquiries([]);
    setIsAdminMode(false);
    setAdminView('dashboard');
    setSelectedJobFilter(null);
    if (notice) {
      setSessionNotice(notice);
      setIsLoginModalOpen(true);
    } else {
      setSessionNotice(null);
    }
  }, []);

  const handleAuthExpired = useCallback(() => {
    clearSessionState('Your session has expired. Please sign in again.');
  }, [clearSessionState]);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}, overrideToken?: string): Promise<Response> => {
      const token = overrideToken ?? authToken;
      const headers = new Headers(options.headers || {});
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...options, headers });
      if (res.status === 401) {
        handleAuthExpired();
      }
      return res;
    },
    [authToken, handleAuthExpired]
  );

  const loadPublicData = useCallback(() => {
    fetch('/api/projects')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setProjects(Array.isArray(data) ? data : []))
      .catch(() => {});

    fetch('/api/jobs')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setJobs(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const loadAdminData = useCallback(
    (token: string, role: AuthenticatedAdmin['role']) => {
      authFetch('/api/jobs', {}, token)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data) => setJobs(Array.isArray(data) ? data : []))
        .catch(() => {});

      if (role === 'owner') {
        authFetch('/api/applications', {}, token)
          .then((res) => (res.ok ? res.json() : Promise.reject()))
          .then((data) => setApplications(Array.isArray(data) ? data : []))
          .catch(() => {});

        authFetch('/api/inquiries', {}, token)
          .then((res) => (res.ok ? res.json() : Promise.reject()))
          .then((data) => setInquiries(Array.isArray(data) ? data : []))
          .catch(() => {});

        authFetch('/api/settings', {}, token)
          .then((res) => (res.ok ? res.json() : Promise.reject()))
          .then((data) => {
            if (data && data.profile) setSettings(data);
          })
          .catch(() => {});
      } else {
        setApplications([]);
        setInquiries([]);
      }
    },
    [authFetch]
  );

  // Sync /admin URL path and hash changes with Admin Mode / Login Modal
  useEffect(() => {
    const handleUrlChange = () => {
      const pathname = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/') || hash === '#admin';

      if (isAdminRoute) {
        if (isAuthenticated) {
          setIsAdminMode(true);
          setIsLoginModalOpen(false);
        } else {
          setIsAdminMode(false);
          setIsLoginModalOpen(true);
        }
      }
    };

    handleUrlChange();
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, [isAuthenticated]);

  // Guard restricted admin views for Editors
  useEffect(() => {
    if (currentUser?.role === 'editor' && (adminView === 'applications' || adminView === 'inquiries')) {
      setAdminView('dashboard');
    }
  }, [currentUser, adminView]);

  // Fetch public catalog on mount
  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  // Handlers
  const handlePublicNavigate = (tab: PublicTab | 'admin') => {
    if (tab === 'admin') {
      if (isAuthenticated) {
        setIsAdminMode(true);
        setAdminView('dashboard');
        window.history.pushState(null, '', '/admin');
      } else {
        setSessionNotice(null);
        setIsLoginModalOpen(true);
        window.history.pushState(null, '', '/admin');
      }
    } else {
      setIsAdminMode(false);
      setActiveTab(tab);
      if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
        window.history.pushState(null, '', '/');
      }
    }
  };

  const handleAdminNavigate = (view: AdminView) => {
    if (!isOwner && (view === 'applications' || view === 'inquiries')) {
      setAdminView('dashboard');
      return;
    }
    setAdminView(view);
  };

  const handleLoginSuccess = (user: AuthenticatedAdmin, token: string) => {
    setAuthToken(token);
    setCurrentUser(user);
    setSessionNotice(null);
    setIsLoginModalOpen(false);
    setIsAdminMode(true);
    setAdminView(user.mustChangePassword ? 'settings' : 'dashboard');
    window.history.pushState(null, '', '/admin');
    loadAdminData(token, user.role);
  };

  const handleTokenUpdated = (token: string, user: AuthenticatedAdmin) => {
    setAuthToken(token);
    setCurrentUser(user);
  };

  const handleLogout = async () => {
    if (authToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    clearSessionState();
    loadPublicData();
    window.history.pushState(null, '', '/');
  };

  // Projects Handlers (Owner & Editor)
  const handleAddProject = (p: Omit<Project, 'id' | 'lastEdited' | 'editedBy'>) => {
    const newProj: Project = {
      ...p,
      id: `proj-${Date.now()}`,
      lastEdited: 'Just now',
      editedBy: currentUser?.name || currentUser?.email || 'Admin',
    };
    setProjects((prev) => [newProj, ...prev]);

    authFetch('/api/projects', {
      method: 'POST',
      body: JSON.stringify(newProj),
    }).catch(() => {});
  };

  const handleUpdateProject = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

    authFetch(`/api/projects/${encodeURIComponent(updated.id)}`, {
      method: 'PUT',
      body: JSON.stringify(updated),
    }).catch(() => {});
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));

    authFetch(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  // Jobs Handlers (Owner & Editor)
  const handleAddJob = (j: Omit<JobPosting, 'id' | 'postedDate'>) => {
    const newJob: JobPosting = {
      ...j,
      id: `job-${Date.now()}`,
      postedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
    };
    setJobs((prev) => [newJob, ...prev]);

    authFetch('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(newJob),
    }).catch(() => {});
  };

  const handleUpdateJob = (updated: JobPosting) => {
    setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));

    authFetch(`/api/jobs/${encodeURIComponent(updated.id)}`, {
      method: 'PUT',
      body: JSON.stringify(updated),
    }).catch(() => {});
  };

  const handleDeleteJob = (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));

    authFetch(`/api/jobs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  // Application Handlers (Public Submit, Owner Manage)
  const handleSubmitApplication = (appData: {
    candidateName: string;
    email: string;
    phone?: string;
    position: string;
    portfolioUrl: string;
    coverLetter: string;
    resumeName?: string;
    resumeUrl?: string;
    resumeSize?: string;
    resumeType?: string;
    attachments?: Array<{
      name: string;
      url: string;
      type: string;
      size?: string;
      storageType?: 'bucket' | 'local' | 'cloud_sql';
    }>;
    experienceSummary?: Array<{
      role: string;
      company: string;
      period: string;
      description?: string;
    }>;
  }) => {
    const attachments = appData.attachments && appData.attachments.length > 0
      ? appData.attachments
      : appData.resumeName && appData.resumeUrl
        ? [{
            name: appData.resumeName,
            url: appData.resumeUrl,
            type: appData.resumeType || 'PDF Document',
            size: appData.resumeSize || '1.8 MB',
            storageType: 'bucket' as const,
          }]
        : [];

    fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...appData,
        attachments,
      }),
    })
      .then((res) => (res.ok && isOwner ? res.json() : null))
      .then((created) => {
        if (created && created.id && isOwner) {
          setApplications((prev) => [created, ...prev]);
        }
      })
      .catch((err) => {
        console.error('Error posting application:', err);
      });
  };

  const handleUpdateApplication = (updated: Application) => {
    setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));

    authFetch(`/api/applications/${encodeURIComponent(updated.id)}`, {
      method: 'PUT',
      body: JSON.stringify(updated),
    }).catch(() => {});
  };

  // Inquiry Handlers (Public Submit, Owner Manage)
  const handleSubmitInquiry = (inquiry: {
    name: string;
    email: string;
    phone: string;
    projectType: string;
    message: string;
  }) => {
    fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiry),
    })
      .then((res) => (res.ok && isOwner ? res.json() : null))
      .then((created) => {
        if (created && created.id && isOwner) {
          setInquiries((prev) => [created, ...prev]);
        }
      })
      .catch(() => {});
  };

  const handleUpdateInquiry = (updated: ContactInquiry) => {
    setInquiries((prev) => prev.map((inq) => (inq.id === updated.id ? updated : inq)));

    authFetch(`/api/inquiries/${encodeURIComponent(updated.id)}`, {
      method: 'PUT',
      body: JSON.stringify(updated),
    }).catch(() => {});
  };

  const handleDeleteInquiry = (id: string) => {
    setInquiries((prev) => prev.filter((inq) => inq.id !== id));

    authFetch(`/api/inquiries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  // Settings Handler (Owner only)
  const handleUpdateSettings = (newSettings: StudioSettings) => {
    setSettings(newSettings);

    authFetch('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(newSettings),
    }).catch(() => {});
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#f8f9fa] text-[#191c1d] flex flex-col font-sans selection:bg-[#a33e00] selection:text-white antialiased">
      {isAdminMode && isAuthenticated ? (
        /* Admin Portal View Layout */
        <div className="flex-1 flex flex-col md:flex-row min-h-screen">
          {/* Mobile Admin Bar */}
          <div className="md:hidden bg-[#000000] text-white p-4 flex justify-between items-center sticky top-0 z-50">
            <div className="flex items-center gap-3">
              {adminView !== 'dashboard' && (
                <button
                  onClick={() => handleAdminNavigate('dashboard')}
                  className="flex items-center gap-1 text-xs label-caps bg-white/10 hover:bg-[#a33e00] px-2.5 py-1.5 rounded transition-colors text-white font-medium"
                  title="Back to Dashboard"
                >
                  <span className="material-symbols-outlined text-base">arrow_back</span>
                  <span>Dashboard</span>
                </button>
              )}
              <span className="font-serif font-bold text-base md:text-lg">
                {adminView === 'dashboard'
                  ? 'Studio Admin'
                  : adminView === 'projects'
                  ? 'Projects'
                  : adminView === 'jobs'
                  ? 'Job Postings'
                  : adminView === 'applications'
                  ? 'Applications'
                  : adminView === 'inquiries'
                  ? 'Client Inquiries'
                  : isOwner
                  ? 'Settings'
                  : 'Account'}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="text-xs label-caps uppercase bg-white/10 px-3 py-1.5 rounded hover:bg-[#a33e00] transition-colors"
            >
              Sign Out
            </button>
          </div>

          {/* Side Nav */}
          <SideNavBar
            currentView={adminView}
            onNavigate={handleAdminNavigate}
            onExitAdmin={handleLogout}
            inquiriesCount={inquiries.length}
            currentUser={currentUser}
          />

          {/* Admin Content Screen */}
          <div className="flex-1 flex flex-col bg-[#f8f9fa] overflow-y-auto">
            {adminView === 'dashboard' && (
              <AdminDashboard
                projects={projects}
                jobs={jobs}
                applications={applications}
                inquiries={inquiries}
                userRole={currentUser?.role}
                onNavigate={handleAdminNavigate}
                onExitAdmin={handleLogout}
              />
            )}

            {adminView === 'projects' && (
              <AdminProjects
                projects={projects}
                authToken={authToken}
                onAddProject={handleAddProject}
                onUpdateProject={handleUpdateProject}
                onDeleteProject={handleDeleteProject}
                onNavigate={handleAdminNavigate}
              />
            )}

            {adminView === 'jobs' && (
              <AdminJobs
                jobs={jobs}
                applications={isOwner ? applications : []}
                onAddJob={handleAddJob}
                onUpdateJob={handleUpdateJob}
                onDeleteJob={handleDeleteJob}
                onViewApplications={
                  isOwner
                    ? (jobTitle) => {
                        setSelectedJobFilter(jobTitle);
                        setAdminView('applications');
                      }
                    : undefined
                }
                onNavigate={handleAdminNavigate}
              />
            )}

            {adminView === 'applications' && isOwner && (
              <AdminApplications
                applications={applications}
                jobs={jobs}
                authToken={authToken}
                selectedJobFilter={selectedJobFilter}
                onClearJobFilter={() => setSelectedJobFilter(null)}
                onUpdateApplication={handleUpdateApplication}
                onNavigate={handleAdminNavigate}
              />
            )}

            {adminView === 'inquiries' && isOwner && (
              <AdminInquiries
                inquiries={inquiries}
                onUpdateInquiry={handleUpdateInquiry}
                onDeleteInquiry={handleDeleteInquiry}
                onNavigate={handleAdminNavigate}
              />
            )}

            {adminView === 'settings' && (
              <AdminSettings
                settings={settings}
                authToken={authToken}
                currentUser={currentUser}
                onUpdateSettings={handleUpdateSettings}
                onTokenUpdated={handleTokenUpdated}
                onAuthExpired={handleAuthExpired}
                onNavigate={handleAdminNavigate}
              />
            )}
          </div>
        </div>
      ) : (
        /* Public Studio Website Layout */
        <div className="flex-1 flex flex-col">
          <ScrollProgressBeam />
          <TopNavBar activeTab={activeTab} onNavigate={handlePublicNavigate} />

          <div className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab === 'studio' ? 'about' : activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'portfolio' && (
                  <PortfolioView projects={projects} onNavigate={handlePublicNavigate} />
                )}

                {(activeTab === 'about' || activeTab === 'studio') && (
                  <AboutView onNavigate={handlePublicNavigate} />
                )}

                {activeTab === 'careers' && (
                  <CareersView
                    jobs={jobs}
                    onSubmitApplication={handleSubmitApplication}
                  />
                )}

                {activeTab === 'contact' && (
                  <ContactView onSubmitInquiry={handleSubmitInquiry} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <Footer />
        </div>
      )}

      {/* Admin Login / Initial Owner Setup Modal */}
      <AdminLoginModal
        isOpen={isLoginModalOpen}
        sessionNotice={sessionNotice}
        onClose={() => {
          setIsLoginModalOpen(false);
          setSessionNotice(null);
          if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
            window.history.pushState(null, '', '/');
          }
        }}
        onLoginSuccess={handleLoginSuccess}
      />
      </div>
    </MotionConfig>
  );
}

export default App;
