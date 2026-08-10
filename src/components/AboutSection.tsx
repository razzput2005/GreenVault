import type { User } from '../types';
import { SectionTitle } from './SectionTitle';

type AboutSectionProps = {
  currentUser: User | null;
};

const guestCards = [
  {
    title: 'Education',
    body: 'User education details appear here after login.'
  },
  {
    title: 'Hobbies',
    body: 'Profile interests and hobbies are shown here.'
  },
  {
    title: 'Profile',
    body: 'Basic account information is available in this section.'
  }
];

export const AboutSection = ({ currentUser }: AboutSectionProps) => {
  const cards = currentUser
    ? [
        { title: 'Education', body: currentUser.education },
        { title: 'Hobbies', body: currentUser.hobbies.join(' | ') || 'Add hobbies in your profile.' },
        { title: 'Profile Summary', body: currentUser.bio }
      ]
    : guestCards;

  return (
    <section id="about" className="section-shell">
      <div className="container">
        <SectionTitle
          eyebrow="About"
          title="Profile details"
          description="This section shows your basic account information and personal details."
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
