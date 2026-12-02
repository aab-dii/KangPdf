import React, { useRef, useState } from 'react';
import { AlertCircle, Loader2, Trash2, UploadCloud, FileText } from 'lucide-react';

interface ToolPanelProps {
  file: File | null;
  fileMeta?: string;
  onFileSelected: (file: File) => void;
  onClear: () => void;
  isBusy: boolean;
  errorMessage?: string;
  sticker?: string;
  dropTitle?: string;
  dropSubtitle?: string;
  buttonLabel?: string;
  children?: React.ReactNode;
}

const formatSize = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const ToolPanel: React.FC<ToolPanelProps> = ({
  file,
  fileMeta,
  onFileSelected,
  onClear,
  isBusy,
  errorMessage,
  sticker = 'Zero Upload Server',
  dropTitle = 'Tarik & Letakkan File PDF di Sini',
  dropSubtitle = 'Atau klik area ini untuk memilih file PDF (Maks. 50 MB)',
  buttonLabel = 'Pilih File PDF',
  children,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
    const picked = event.dataTransfer.files[0];
    if (picked) onFileSelected(picked);
  };

  return (
    <div className="merge-card">
      <div className="floating-sticker">{sticker}</div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden-input"
        onChange={(event) => {
          const picked = event.target.files?.[0];
          if (picked) onFileSelected(picked);
          event.target.value = '';
        }}
        disabled={isBusy}
      />

      {!file ? (
        <div
          className={`merge-drop ${isDragOver ? 'dropzone-active' : ''}`}
          onDragEnter={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setIsDragOver(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setIsDragOver(false);
          }}
          onDrop={handleDrop}
          onClick={() => !isBusy && inputRef.current?.click()}
        >
          <div className="dropzone-icon">
            {isBusy ? <Loader2 size={32} className="animate-spin" /> : <UploadCloud size={32} />}
          </div>
          <div>
            <h2 className="dropzone-title">{isBusy ? 'Membaca file PDF...' : dropTitle}</h2>
            <p className="dropzone-subtitle">{isBusy ? 'Mohon tunggu sebentar.' : dropSubtitle}</p>
          </div>
          <button
            type="button"
            className="brutal-btn btn-sunny"
            onClick={(event) => {
              event.stopPropagation();
              inputRef.current?.click();
            }}
            disabled={isBusy}
          >
            <FileText size={16} />
            {buttonLabel}
          </button>
        </div>
      ) : (
        <div className="merge-file-list">
          <div className="merge-file-row">
            <span className="merge-file-index">01</span>
            <div className="merge-file-info">
              <span className="merge-file-name" title={file.name}>{file.name}</span>
              <span className="merge-file-meta">{fileMeta || formatSize(file.size)}</span>
            </div>
            <div className="merge-file-actions">
              <button
                type="button"
                className="icon-btn icon-btn-danger"
                onClick={onClear}
                disabled={isBusy}
                title="Ganti file"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="alert-box alert-error">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {file && children}
    </div>
  );
};
