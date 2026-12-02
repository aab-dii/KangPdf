import React from 'react';
import { Scissors } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="app-header">
      <a href="#" className="brand-pill">
        <span className="brand-icon">
          <Scissors size={14} />
        </span>
        <span className="brand-name">Kang PDF</span>
      </a>

      <nav className="header-nav">
        <a href="#fitur-utama" className="nav-link">Fitur Utama</a>
        <a href="#privasi" className="nav-link">Jaminan Privasi</a>
      </nav>

      <div className="privacy-badge">
        <span className="privacy-dot" />
        <span>100% Client-Side &bull; Data Aman di Browser</span>
      </div>
    </header>
  );
};
