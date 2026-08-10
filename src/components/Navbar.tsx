import type { User } from '../types';
import { authRoleLabel } from '../utils/fileInsights';

type NavbarProps = {
  currentUser: User | null;
  onLogout: () => void;
};

const navItems = [
  { href: '#home', label: 'Home' },
  { href: '#about', label: 'About' },
  { href: '#security', label: 'Security' },
  { href: '#files', label: 'Files' },
  { href: '#contact', label: 'Contact' }
];

export const Navbar = ({ currentUser, onLogout }: NavbarProps) => (
  <nav className="navbar navbar-expand-lg portal-navbar sticky-top">
    <div className="container">
      <a className="navbar-brand" href="#home">
        GreenVault
      </a>
      <button
        className="navbar-toggler"
        type="button"
        data-bs-toggle="collapse"
        data-bs-target="#portalNav"
        aria-controls="portalNav"
        aria-expanded="false"
        aria-label="Toggle navigation"
      >
        <span className="navbar-toggler-icon" />
      </button>
      <div className="collapse navbar-collapse" id="portalNav">
        <ul className="navbar-nav mx-auto mb-2 mb-lg-0">
          {navItems.map((item) => (
            <li className="nav-item" key={item.href}>
              <a className="nav-link" href={item.href}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="d-flex align-items-center gap-3">
          {currentUser ? (
            <>
              <div className="user-pill">
                <span>{currentUser.name}</span>
                <small>{authRoleLabel(currentUser.role)}</small>
              </div>
              <button className="btn btn-outline-dark btn-sm" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <a className="btn btn-success btn-sm" href="#auth">
              Login / Register
            </a>
          )}
        </div>
      </div>
    </div>
  </nav>
);
