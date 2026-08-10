import { useEffect, useState, startTransition } from 'react';
import { AboutSection } from './components/AboutSection';
import { AuthenticationSecuritySection } from './components/authentication-security/AuthenticationSecuritySection';
import { AuthPanel } from './components/AuthPanel';
import { ContactSection } from './components/ContactSection';
import { Dashboard } from './components/Dashboard';
import { FilesSection } from './components/FilesSection';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { api } from './services/api';
import type {
  AppFile,
  ContactForm,
  Credentials,
  FileAction,
  FileVerificationStatus,
  RegisterPayload,
  UploadPayload,
  User
} from './types';

export const App = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [files, setFiles] = useState<AppFile[]>([]);
  const [authLoading, setAuthLoading] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    api.init();

    const loadData = async () => {
      const [session, allFiles] = await Promise.all([api.getSession(), api.getFiles()]);
      startTransition(() => {
        setCurrentUser(session);
        setFiles(allFiles);
        setAppReady(true);
      });
    };

    void loadData();
  }, []);

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('.reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.2 }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [currentUser, files, appReady]);

  const refreshFiles = async () => {
    const allFiles = await api.getFiles();
    setFiles(allFiles);
  };

  const handleLogin = async (payload: Credentials) => {
    setAuthLoading(true);
    try {
      const user = await api.login(payload);
      setCurrentUser(user);
      setNotice(`Signed in as ${user.role === 'admin' ? 'admin' : 'student'}.`);
      await refreshFiles();
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (payload: RegisterPayload) => {
    setAuthLoading(true);
    try {
      const user = await api.register(payload);
      setCurrentUser(user);
      setNotice('Account created and session started.');
      await refreshFiles();
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
    setNotice('You have been logged out.');
  };

  const handleUploadPhoto = async (file: File) => {
    if (!currentUser) return;
    const nextUser = await api.uploadProfilePhoto(currentUser.id, file);
    setCurrentUser(nextUser);
    setNotice('Profile photo updated.');
  };

  const handleNameUpdate = async (name: string) => {
    if (!currentUser) return;
    const nextUser = await api.updateProfile(currentUser.id, { name });
    setCurrentUser(nextUser);
    await refreshFiles();
    setNotice('Profile name updated.');
  };

  const handleUploadFile = async (payload: UploadPayload) => {
    if (!currentUser) return;
    setFileBusy(true);
    try {
      const nextFiles = await api.uploadFile(currentUser, payload);
      setFiles(nextFiles);
      setNotice('File uploaded successfully.');
    } finally {
      setFileBusy(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!currentUser) return;
    setFileBusy(true);
    try {
      const nextFiles = await api.deleteFile(currentUser, fileId);
      setFiles(nextFiles);
      setNotice('File deleted.');
    } finally {
      setFileBusy(false);
    }
  };

  const handleFileAction = async (fileId: string, action: FileAction, rating = 0) => {
    if (!currentUser) return;
    setFileBusy(true);
    try {
      const nextFiles = await api.recordFileAction(fileId, action, rating);
      setFiles(nextFiles);
      if (action === 'download') {
        setNotice('Download tracked.');
      } else if (action === 'like') {
        setNotice('Helpful vote saved.');
      } else if (action === 'report') {
        setNotice('Report noted for review.');
      } else if (action === 'review') {
        setNotice('Review submitted.');
      }
    } finally {
      setFileBusy(false);
    }
  };

  const handleVerifyFile = async (fileId: string, status: FileVerificationStatus) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    setFileBusy(true);
    try {
      const nextFiles = await api.updateFileVerification(fileId, status);
      setFiles(nextFiles);
      setNotice(status === 'unverified' ? 'Verification cleared.' : 'File verification updated.');
    } finally {
      setFileBusy(false);
    }
  };

  const handleContactSubmit = async (payload: ContactForm) => {
    await api.saveContactMessage(payload);
    setNotice('Contact message captured.');
  };

  if (!appReady) {
    return (
      <div className="auth-screen auth-screen--loading">
        <div className="auth-loading-card">Loading application...</div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="auth-screen">
        <div className="container">
          <div className="row align-items-center g-5 min-vh-100">
            <div className="col-lg-5">
              <div className="auth-screen__intro reveal is-visible">
                <span className="section-title__eyebrow">Secure Login</span>
                <h1>Welcome My Portal</h1>
                <p>
                   Students and admins can log in or register first. After successful authentication, they can access the dashboard, files, and role-aware smart features.
                </p>
              </div>
            </div>
            <div className="col-lg-7">
              <AuthPanel loading={authLoading} onLogin={handleLogin} onRegister={handleRegister} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Navbar currentUser={currentUser} onLogout={handleLogout} />
      <Hero currentUser={currentUser} />
      {notice ? (
        <div className="container">
          <div className="alert alert-success notice-banner">{notice}</div>
        </div>
      ) : null}
      <Dashboard
        currentUser={currentUser}
        files={files}
        onPhotoUpload={handleUploadPhoto}
        onNameUpdate={handleNameUpdate}
      />
      <AboutSection currentUser={currentUser} />
      <AuthenticationSecuritySection currentUser={currentUser} />
      <FilesSection
        currentUser={currentUser}
        files={files}
        busy={fileBusy}
        onUpload={handleUploadFile}
        onDelete={handleDeleteFile}
        onFileAction={handleFileAction}
        onVerifyFile={handleVerifyFile}
      />
      <ContactSection onSubmit={handleContactSubmit} />
    </div>
  );
};
