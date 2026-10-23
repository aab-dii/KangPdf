import React from 'react';
import { Scissors, ShieldCheck } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="app-header">
      <div className="logo-group">
        <div className="logo-icon-wrapper">
          <Scissors size={24} />
        </div>
        <div className="logo-text">
          <h1>Kang PDF</h1>
          <p>Pemisah & Penamaan Cerdas Dokumen</p>
        </div>
      </div>

      <div className="header-badges">
        <div className="privacy-badge">
          <ShieldCheck size={16} />
          <span>100% Client-Side (Data Aman di Browser)</span>
        </div>
      </div>
    </header>
  );
};
