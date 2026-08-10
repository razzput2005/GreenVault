import type { User } from '../../types';
import { authRoleLabel } from '../../utils/fileInsights';
import { SectionTitle } from '../SectionTitle';

type AuthenticationSecuritySectionProps = {
  currentUser: User | null;
};

const guestCards = [
  {
    title: 'Secure Login Flow',
    body: 'Login and registration are handled through a protected authentication flow.'
  },
  {
    title: 'Role-Based Access',
    body: 'Permissions change based on whether the signed-in account is a user or admin.'
  },
  {
    title: 'Session Handling',
    body: 'Sessions are created on sign-in and cleared on logout to keep access controlled.'
  }
];

export const AuthenticationSecuritySection = ({ currentUser }: AuthenticationSecuritySectionProps) => {
  const cards = currentUser
    ? [
        {
          title: 'Secure Login Flow',
          body: `Signed in as ${authRoleLabel(currentUser.role)} with protected authentication state.`
        },
        {
          title: 'Role-Based Access',
          body:
            currentUser.role === 'admin'
              ? 'Admin accounts can verify files, review submissions, and manage shared content.'
              : 'User accounts can upload, download, and manage their own profile content safely.'
        },
        {
          title: 'Session Handling',
          body: 'Logout clears the session token and the app refreshes the active user state.'
        }
      ]
    : guestCards;

  return (
    <section id="security" className="section-shell">
      <div className="container">
        <SectionTitle
          eyebrow="Security"
          title="Authentication & Security Implementation"
          description="Login, session, and access control details are grouped here in a dedicated module."
        />
        <div className="row g-4 mt-1">
          {cards.map((card, index) => (
            <div className="col-md-4" key={card.title}>
              <article className={`info-card reveal reveal-step-${index + 1}`}>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
