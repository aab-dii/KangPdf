import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Eye, Sparkles, Loader2, FileScan } from 'lucide-react';
import type { PageInfo } from '../types';

interface PageGridProps {
  pages: PageInfo[];
  onRunOcrAll: () => void;
  isOcrRunning: boolean;
  ocrProgressMessage?: string;
}

export const PageGrid: React.FC<PageGridProps> = ({
  pages,
  onRunOcrAll,
  isOcrRunning,
  ocrProgressMessage,
}) => {
  const [selectedPageForPreview, setSelectedPageForPreview] = useState<PageInfo | null>(null);

  const scannedPagesCount = pages.filter((p) => !p.hasText && !p.isOcrDone).length;
  const ocrDoneCount = pages.filter((p) => p.isOcrDone).length;

  return (
    <div className="glass-card" style={{ marginBottom: 24, paddingBottom: 16 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div className="section-title" style={{ margin: 0 }}>
          <div className="section-number">1</div>
          <span>Pratinjau Halaman ({pages.length})</span>
        </div>

        {/* Global OCR Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {scannedPagesCount > 0 && !isOcrRunning && (
            <button
              type="button"
              className="btn btn-outline-emerald btn-sm"
              onClick={onRunOcrAll}
              title="Pindai teks dari foto/scan dengan OCR Tesseract"
            >
              <FileScan size={15} />
              <span>Jalankan OCR ({scannedPagesCount} Hal Foto/Scan)</span>
            </button>
          )}

          {isOcrRunning && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(99, 102, 241, 0.15)',
                color: '#a5b4fc',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.8rem',
                border: '1px solid rgba(99, 102, 241, 0.3)',
              }}
            >
              <Loader2 size={14} className="animate-spin" />
              <span>{ocrProgressMessage || 'Memproses OCR...'}</span>
            </div>
          )}

          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Geser untuk melihat halaman lain →
          </span>
        </div>
      </div>

      {scannedPagesCount > 0 && ocrDoneCount === 0 && !isOcrRunning && (
        <div className="alert-box alert-warning" style={{ marginBottom: 16 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div>
            Terdeteksi <strong>{scannedPagesCount} halaman berupa foto/scan (tanpa teks digital)</strong>.
            Klik tombol <strong>"Jalankan OCR"</strong> di atas agar nama orang, tanggal, dan NIK pada gambar dapat dibaca otomatis!
          </div>
        </div>
      )}

      <div className="thumbnail-scroller">
        {pages.map((page) => {
          const hasAnyText = page.hasText || page.isOcrDone || Boolean(page.ocrText);

          return (
            <div key={page.pageNumber} className="thumbnail-card">
              <div className="thumbnail-image-box">
                {page.thumbnailUrl ? (
                  <img src={page.thumbnailUrl} alt={`Halaman ${page.pageNumber}`} loading="lazy" />
                ) : (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Memuat...</div>
                )}
              </div>

              <div className="thumbnail-badge">Hal {page.pageNumber}</div>

              <div className="thumbnail-meta">
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {page.isOcrDone ? (
                    <>
                      <Sparkles size={13} style={{ color: 'var(--accent-cyan)' }} />
                      <span style={{ color: 'var(--accent-cyan)' }}>OCR OK</span>
                    </>
                  ) : page.hasText ? (
                    <>
                      <CheckCircle2 size={13} style={{ color: 'var(--accent-emerald)' }} />
                      <span>Teks OK</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={13} style={{ color: 'var(--accent-amber)' }} />
                      <span>Foto/Scan</span>
                    </>
                  )}
                </span>

                {hasAnyText && (
                  <button
                    type="button"
                    title="Lihat teks yang diekstrak"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: 2,
                    }}
                    onClick={() => setSelectedPageForPreview(page)}
                  >
                    <Eye size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Text preview modal */}
      {selectedPageForPreview && (
        <div className="modal-overlay" onClick={() => setSelectedPageForPreview(null)}>
          <div
            className="modal-content"
            style={{ maxWidth: 540, textAlign: 'left' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  Teks Halaman {selectedPageForPreview.pageNumber}
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {selectedPageForPreview.isOcrDone ? 'Hasil Ekstraksi OCR Tesseract' : 'Teks Digital PDF'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedPageForPreview(null)}
              >
                Tutup
              </button>
            </div>
            <pre
              style={{
                background: 'var(--bg-input)',
                padding: 16,
                borderRadius: 'var(--radius-md)',
                fontSize: '0.82rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-main)',
                whiteSpace: 'pre-wrap',
                maxHeight: '350px',
                overflowY: 'auto',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {(selectedPageForPreview.ocrText || selectedPageForPreview.text || '').trim() ||
                '(Tidak ada teks terdeteksi pada halaman ini)'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
