import React from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import type { SourceDocument } from '../types';

interface DocumentBarProps {
  document: SourceDocument;
  onReset: () => void;
}

export const DocumentBar: React.FC<DocumentBarProps> = ({ document, onReset }) => {
  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="doc-bar">
      <div className="doc-info">
        <div className="doc-icon">
          <FileText size={22} />
        </div>
        <div className="doc-meta">
          <h3 title={document.fileName}>{document.fileName}</h3>
          <span>
            {document.pageCount} Halaman • {formatSize(document.sizeBytes)} • Siap diproses
          </span>
        </div>
      </div>

      <button type="button" className="btn btn-secondary btn-sm" onClick={onReset}>
        <RefreshCw size={14} />
        <span>Ganti Dokumen</span>
      </button>
    </div>
  );
};
