type SectionTitleProps = {
  eyebrow: string;
  title: string;
  description: string;
  align?: 'start' | 'center';
};

export const SectionTitle = ({
  eyebrow,
  title,
  description,
  align = 'start'
}: SectionTitleProps) => (
  <div className={`section-title text-${align} reveal`}>
    <span className="section-title__eyebrow">{eyebrow}</span>
    <h2>{title}</h2>
    <p>{description}</p>
  </div>
);
