import React, { useRef, useState } from 'react';
import { UploadCloud, FileText, Sparkles, AlertCircle } from 'lucide-react';

interface DropzoneProps {
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  isLoading: boolean;
  errorMessage?: string;
}

export const Dropzone: React.FC<DropzoneProps> = ({
  onFileSelected,
  onLoadSample,
  isLoading,
  errorMessage,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      onFileSelected(file);
    }
  };

  return (
    <div style={{ maxWidth: 840, margin: '0 auto' }}>
      <div
        className={`dropzone-area ${isDragOver ? 'drag-over' : ''}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isLoading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          style={{ display: 'none' }}
          onChange={handleInputChange}
          disabled={isLoading}
        />

        <div className="dropzone-icon">
          <UploadCloud size={34} />
        </div>

        <h2 className="dropzone-title">Tarik & Letakkan File PDF di Sini</h2>
        <p className="dropzone-subtitle">
          Atau klik area ini untuk memilih file PDF dari komputer Anda (Maks. 50 MB)
        </p>

        <div className="dropzone-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
          >
            <FileText size={18} />
            <span>Pilih File PDF</span>
          </button>

          <button
            type="button"
            className="btn btn-outline-emerald"
            onClick={onLoadSample}
            disabled={isLoading}
          >
            <Sparkles size={18} />
            <span>Coba Dokumen Contoh (Slip Gaji)</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="alert-box alert-error" style={{ marginTop: 16 }}>
          <AlertCircle size={20} style={{ flexShrink: 0 }} />
          <div>
            <strong>Gagal Membaca File:</strong> {errorMessage}
          </div>
        </div>
      )}

      {/* Feature highlights below dropzone */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginTop: 32 }}>
        <div className="glass-card" style={{ padding: 18 }}>
          <div style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 6 }}>
            ⚡ Deteksi Label Otomatis
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Mendeteksi label seperti <code>Nama:</code>, <code>NIK:</code>, atau nomor faktur secara cerdas dari isi teks halaman.
          </p>
        </div>

        <div className="glass-card" style={{ padding: 18 }}>
          <div style={{ color: 'var(--accent-cyan)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 6 }}>
            ✂️ Mode Fleksibel
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Pisahkan 1 halaman menjadi 1 file, atau bagi berdasarkan rentang halaman khusus (misal rapor 3 halaman/siswa).
          </p>
        </div>

        <div className="glass-card" style={{ padding: 18 }}>
          <div style={{ color: 'var(--accent-emerald)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 6 }}>
            🛡️ Privasi 100% Terjaga
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Seluruh berkas diproses di RAM peramban Anda. Dokumen sensitif tidak pernah diunggah ke server manapun.
          </p>
        </div>
      </div>
    </div>
  );
};
