import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Eye, Sparkles, Loader2, FileScan, Trash2, RotateCcw, RotateCw, Download } from 'lucide-react';
import type { PageInfo } from '../types';

interface PageGridProps {
  pages: PageInfo[];
  onRunOcrAll: () => void;
  isOcrRunning: boolean;
  ocrProgressMessage?: string;
  removedPages: number[];
  onTogglePageRemoved: (pageNumber: number) => void;
  onClearRemoved: () => void;
  onExportWithoutRemoved: () => void;
  isExportingWithoutRemoved: boolean;
  pageRotations: Record<number, number>;
  onRotatePage: (pageNumber: number) => void;
}

export const PageGrid: React.FC<PageGridProps> = ({
  pages,
  onRunOcrAll,
  isOcrRunning,
  ocrProgressMessage,
  removedPages,
  onTogglePageRemoved,
  onClearRemoved,
  onExportWithoutRemoved,
  isExportingWithoutRemoved,
  pageRotations,
  onRotatePage,
}) => {
  const [selectedPageForPreview, setSelectedPageForPreview] = useState<PageInfo | null>(null);
  const scannedPagesCount = pages.filter((p) => !p.hasText && !p.isOcrDone).length;
  const ocrDoneCount = pages.filter((p) => p.isOcrDone).length;
  const removedSet = new Set(removedPages);

  return (
    <div className="panel-card" style={{ marginBottom: 24, paddingBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div className="section-title" style={{ margin: 0 }}>
          <div className="section-number">1</div>
          <span>Pratinjau Halaman ({pages.length})</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {scannedPagesCount > 0 && !isOcrRunning && (
            <button type="button" className="brutal-btn btn-sm" style={{ background: 'var(--tealbox)' }} onClick={onRunOcrAll}>
              <FileScan size={15} />
              <span>Jalankan OCR ({scannedPagesCount} Hal Foto/Scan)</span>
            </button>
          )}
          {isOcrRunning && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--periwinkle)', padding: '6px 12px', border: '1.5px solid var(--ink)', borderRadius: 9999, fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700 }}>
              <Loader2 size={14} className="animate-spin" />
              <span>{ocrProgressMessage || 'Memproses OCR...'}</span>
            </div>
          )}
          <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#52525b' }}>Geser untuk lihat halaman lain →</span>
        </div>
      </div>

      {removedPages.length > 0 && (
        <div className="page-manage-bar">
          <div className="page-manage-text">
            <Trash2 size={16} />
            <span><strong>{removedPages.length} halaman</strong> ditandai untuk dihapus.</span>
          </div>
          <div className="page-manage-actions">
            <button type="button" className="brutal-btn btn-sm" onClick={onClearRemoved} disabled={isExportingWithoutRemoved}>
              <RotateCcw size={13} />
              Batalkan
            </button>
            <button
              type="button"
              className="brutal-btn btn-sm btn-danger"
              onClick={onExportWithoutRemoved}
              disabled={isExportingWithoutRemoved || removedPages.length >= pages.length}
            >
              {isExportingWithoutRemoved ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              {isExportingWithoutRemoved ? 'Membuat PDF...' : 'Hapus & Unduh PDF'}
            </button>
          </div>
        </div>
      )}

      {scannedPagesCount > 0 && ocrDoneCount === 0 && !isOcrRunning && (
        <div className="alert-box alert-warning" style={{ marginBottom: 16 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div>Terdeteksi <strong>{scannedPagesCount} halaman foto/scan</strong>. Klik <strong>"Jalankan OCR"</strong> agar teks terbaca otomatis.</div>
        </div>
      )}

      <div className="thumbnail-scroller">
        {pages.map((page) => {
          const hasAnyText = page.hasText || page.isOcrDone || Boolean(page.ocrText);
          const isRemoved = removedSet.has(page.pageNumber);
          const rotation = pageRotations[page.pageNumber] || 0;
          return (
            <div key={page.pageNumber} className={`thumbnail-card ${isRemoved ? 'is-removed' : ''}`}>
              <div className="thumbnail-image-box">
                {page.thumbnailUrl ? <img src={page.thumbnailUrl} alt={`Halaman ${page.pageNumber}`} loading="lazy" /> : <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>Memuat...</div>}
              </div>
              <div className="thumbnail-badge">Hal {page.pageNumber}</div>

              {rotation > 0 && <span className="thumbnail-rotation-badge">{rotation}°</span>}

              {!isRemoved && (
                <button
                  type="button"
                  className="thumbnail-rotate"
                  onClick={() => onRotatePage(page.pageNumber)}
                  title={`Putar 90° (sekarang ${rotation}°)`}
                >
                  <RotateCw size={13} />
                </button>
              )}

              <button
                type="button"
                className={`thumbnail-delete ${isRemoved ? 'is-active' : ''}`}
                onClick={() => onTogglePageRemoved(page.pageNumber)}
                title={isRemoved ? 'Pulihkan halaman ini' : 'Hapus halaman ini'}
              >
                {isRemoved ? <RotateCcw size={13} /> : <Trash2 size={13} />}
              </button>
              <div className="thumbnail-meta">
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                  {isRemoved ? (
                    <>
                      <Trash2 size={13} />
                      <span>Dihapus</span>
                    </>
                  ) : page.isOcrDone ? (
                    <><Sparkles size={13} /><span>OCR OK</span></>
                  ) : page.hasText ? (
                    <><CheckCircle2 size={13} /><span>Teks OK</span></>
                  ) : (
                    <><AlertTriangle size={13} /><span>Foto/Scan</span></>
                  )}
                </span>
                {hasAnyText && (
                  <button type="button" title="Lihat teks" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }} onClick={() => setSelectedPageForPreview(page)}>
                    <Eye size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedPageForPreview && (
        <div className="modal-overlay" onClick={() => setSelectedPageForPreview(null)}>
          <div className="modal-content" style={{ maxWidth: 540, textAlign: 'left' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Teks Halaman {selectedPageForPreview.pageNumber}</h3>
                <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#52525b' }}>
                  {selectedPageForPreview.isOcrDone ? 'Hasil Ekstraksi OCR Tesseract' : 'Teks Digital PDF'}
                </span>
              </div>
              <button type="button" className="brutal-btn btn-sm" onClick={() => setSelectedPageForPreview(null)}>Tutup</button>
            </div>
            <pre style={{ background: '#fff', padding: 16, border: '1.5px solid var(--ink)', borderRadius: 8, fontSize: '0.82rem', fontFamily: 'var(--font-mono)', whiteSpace: 'pre-wrap', maxHeight: 350, overflowY: 'auto' }}>
              {(selectedPageForPreview.ocrText || selectedPageForPreview.text || '').trim() || '(Tidak ada teks terdeteksi pada halaman ini)'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
