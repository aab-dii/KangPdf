import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface ToolIntroProps {
  badge: string;
  title: React.ReactNode;
  description: string;
  benefits?: string[];
}

export const ToolIntro: React.FC<ToolIntroProps> = ({ badge, title, description, benefits }) => {
  return (
    <section className="hero-copy">
      <div className="ocr-badge">{badge}</div>
      <h1 className="hero-title">{title}</h1>
      <p className="hero-subtitle">{description}</p>
      {benefits && benefits.length > 0 && (
        <div className="merge-benefits">
          {benefits.map((benefit) => (
            <span key={benefit}>
              <CheckCircle2 size={15} />
              {benefit}
            </span>
          ))}
        </div>
      )}
    </section>
  );
};
