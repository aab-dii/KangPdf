import React, { useRef, useState } from 'react';
import { UploadCloud, FileText, AlertCircle } from 'lucide-react';

interface DropzoneProps {
  onFileSelected: (file: File) => void;
  isLoading: boolean;
  errorMessage?: string;
}

export const Dropzone: React.FC<DropzoneProps> = ({
  onFileSelected,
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
      onFileSelected(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="dropzone-card">
      <div className="floating-sticker">Zero Upload Server</div>

      <div
        className={`dropzone-area ${isDragOver ? 'dropzone-active' : ''}`}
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
          className="hidden-input"
          onChange={(e) => e.target.files && onFileSelected(e.target.files[0])}
          disabled={isLoading}
        />

        <div className="inner-area">
          <div className="dropzone-icon">
            <UploadCloud size={32} />
          </div>

          <div>
            <h2 className="dropzone-title">Tarik &amp; Letakkan File PDF di Sini</h2>
            <p className="dropzone-subtitle">
              Atau klik area ini untuk memilih file PDF dari komputer Anda (Maks. 50 MB)
            </p>
          </div>

          <button
            type="button"
            className="brutal-btn btn-sunny"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            disabled={isLoading}
          >
            <FileText size={16} />
            Pilih File PDF
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="alert-box alert-error">
          <AlertCircle size={20} />
          <span><strong>Gagal Membaca File:</strong> {errorMessage}</span>
        </div>
      )}
    </div>
  );
};
