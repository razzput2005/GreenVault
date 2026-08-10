import { defaultAvatar } from '../data/mockData';
import type { User } from '../types';
import { authRoleLabel } from '../utils/fileInsights';

type HeroProps = {
  currentUser: User | null;
};

export const Hero = ({ currentUser }: HeroProps) => (
  <section id="home" className="hero-section">
    <div className="container">
      <div className="row align-items-center g-5">
        <div className="col-lg-6">
          <div className="hero-copy reveal">
            <span className="hero-copy__eyebrow">Dashboard</span>
            <h1>Secure file access and account management.</h1>
            <p>
              Login to view files, update your profile, and manage content based on your role.
            </p>
            <div className="hero-copy__actions">
              <a className="btn btn-success btn-lg" href="#files">
                Open Files
              </a>
              <a className="btn btn-outline-success btn-lg" href="#contact">
                Contact
              </a>
            </div>
            <div className="hero-metrics">
              <div>
                <strong>Access</strong>
                <span>Student and admin</span>
              </div>
              <div>
                <strong>Files</strong>
                <span>Upload and download</span>
              </div>
              <div>
                <strong>Profile</strong>
                <span>Edit name and photo</span>
              </div>
            </div>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="hero-visual reveal reveal-delay">
            <div className="hero-portrait">
              <img src={currentUser?.avatar ?? defaultAvatar} alt="Profile" />
            </div>
            <div className="hero-card hero-card--top">
              <span>Signed in as</span>
              <strong>{currentUser?.name ?? 'Guest visitor'}</strong>
            </div>
            <div className="hero-card hero-card--bottom">
              <span>Current access</span>
              <strong>{currentUser ? authRoleLabel(currentUser.role) : 'public preview'}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);
