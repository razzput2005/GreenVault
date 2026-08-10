import React, { useEffect, useState } from 'react';
import { defaultAvatar } from '../data/mockData';
import type { AppFile, User } from '../types';
import { authRoleLabel } from '../utils/fileInsights';
import { SectionTitle } from './SectionTitle';

type DashboardProps = {
  currentUser: User;
  files: AppFile[];
  onPhotoUpload: (file: File) => Promise<void>;
  onNameUpdate: (name: string) => Promise<void>;
};

export const Dashboard = ({ currentUser, files, onPhotoUpload, onNameUpdate }: DashboardProps) => {
  const [uploading, setUploading] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [name, setName] = useState(currentUser.name);

  useEffect(() => {
    setName(currentUser.name);
  }, [currentUser.name]);

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onPhotoUpload(file);
    } finally {
      setUploading(false);
    }
  };

  const handleNameSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName === currentUser.name) {
      return;
    }
    setSavingName(true);
    try {
      await onNameUpdate(trimmedName);
    } finally {
      setSavingName(false);
    }
  };

  const uploadedByUser = files.filter((entry) => entry.uploaderId === currentUser.id).length;

  return (
    <section className="section-shell section-shell--tight">
      <div className="container">
        <div className="dashboard-panel reveal">
          <div className="row g-4 align-items-center">
            <div className="col-lg-4">
              <SectionTitle
                eyebrow="Dashboard"
                title={`Welcome back, ${currentUser.name}`}
                description="Personalized account details, quick stats, and profile controls are grouped into a single role-aware dashboard."
              />
            </div>
            <div className="col-lg-3">
              <div className="profile-card">
                <img src={currentUser.avatar ?? defaultAvatar} alt={currentUser.name} />
                <div>
                  <strong>{authRoleLabel(currentUser.role)}</strong>
                  <p>{currentUser.education}</p>
                </div>
                <form className="profile-edit-form" onSubmit={handleNameSubmit}>
                  <label className="form-label mb-1">Profile name</label>
                  <input
                    className="form-control"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your name"
                  />
                  <button className="btn btn-success btn-sm mt-2" type="submit" disabled={savingName}>
                    {savingName ? 'Saving...' : 'Save name'}
                  </button>
                </form>
                <label className="btn btn-outline-success btn-sm mt-2">
                  {uploading ? 'Uploading...' : 'Upload photo'}
                  <input hidden type="file" accept="image/*" onChange={handlePhotoChange} />
                </label>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="stats-grid">
                <article>
                  <strong>{files.length}</strong>
                  <span>Total shared files</span>
                </article>
                <article>
                  <strong>{uploadedByUser}</strong>
                  <span>Files you uploaded</span>
                </article>
                <article>
                  <strong>{currentUser.hobbies.length}</strong>
                  <span>Profile interests</span>
                </article>
                <article>
                  <strong>{currentUser.role === 'admin' ? 'Full' : 'View'}</strong>
                  <span>Access level</span>
                </article>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
