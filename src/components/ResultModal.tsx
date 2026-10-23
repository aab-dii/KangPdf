import React from 'react';
import { Download, Archive, CheckCircle2, RefreshCw, FileText, X } from 'lucide-react';
import type { OutputFileItem } from '../types';
import { downloadBlob } from '../lib/zip';

interface ResultModalProps {
  items: OutputFileItem[];
  isZipping: boolean;
  onDownloadAllZip: () => void;
  onReset: () => void;
  onClose: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  items,
  isZipping,
  onDownloadAllZip,
  onReset,
  onClose,
}) => {
  const formatSize = (bytes?: number) => {
    if (!bytes) return '-';
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleDownloadSingle = (item: OutputFileItem) => {
    if (item.pdfBlob) {
      const fileName = item.finalName.endsWith('.pdf') ? item.finalName : `${item.finalName}.pdf`;
      downloadBlob(item.pdfBlob, fileName);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--accent-emerald-bg)',
                color: 'var(--accent-emerald)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CheckCircle2 size={22} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Pemisahan Selesai!</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {items.length} file PDF berhasil dipisahkan dan dinamai
              </p>
            </div>
          </div>

          <button
            type="button"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        {/* Primary Action: Download All in ZIP */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(6, 182, 212, 0.15) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: 'var(--radius-lg)',
            padding: 20,
            marginBottom: 24,
            textAlign: 'center',
          }}
        >
          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', maxWidth: 360, margin: '0 auto' }}
            onClick={onDownloadAllZip}
            disabled={isZipping}
          >
            <Archive size={20} />
            <span>{isZipping ? 'Membuat ZIP...' : 'Unduh Semua File (ZIP)'}</span>
          </button>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 8 }}>
            Semua {items.length} file dikemas ke dalam satu file arsip .zip
          </p>
        </div>

        {/* File List for Single Download */}
        <div style={{ textAlign: 'left', marginBottom: 24 }}>
          <h4 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
            Daftar File ({items.length} Berkas):
          </h4>

          <div
            style={{
              maxHeight: 260,
              overflowY: 'auto',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(15, 23, 42, 0.4)',
            }}
          >
            {items.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderBottom: idx === items.length - 1 ? 'none' : '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <FileText size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={item.finalName}
                    >
                      {item.finalName}.pdf
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Hal {item.range.start === item.range.end ? item.range.start : `${item.range.start}-${item.range.end}`} • {formatSize(item.sizeBytes)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleDownloadSingle(item)}
                  title="Unduh file ini saja"
                  style={{ flexShrink: 0, padding: '4px 10px', fontSize: '0.78rem' }}
                >
                  <Download size={13} />
                  <span>Unduh</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
          <button type="button" className="btn btn-secondary" onClick={onReset}>
            <RefreshCw size={15} />
            <span>Mulai Ulang Dokumen Baru</span>
          </button>

          <button type="button" className="btn btn-secondary" onClick={onClose}>
            <span>Tutup</span>
          </button>
        </div>
      </div>
    </div>
  );
};
