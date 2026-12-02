import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Files,
  Loader2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { getPdfPageCount, mergePdfFiles } from '../lib/pdf/merge';
import { MAX_FILE_SIZE_BYTES } from '../lib/pdf/load';
import { downloadBlob } from '../lib/zip';

interface MergeFile {
  id: string;
  file: File;
  pageCount: number;
}

interface MergeResult {
  blob: Blob;
  fileName: string;
  sizeBytes: number;
  pageCount: number;
}

const formatSize = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const MergeWorkspace: React.FC = () => {
  const [files, setFiles] = useState<MergeFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [mergeMessage, setMergeMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [result, setResult] = useState<MergeResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalPages = files.reduce((sum, item) => sum + item.pageCount, 0);
  const totalSize = files.reduce((sum, item) => sum + item.file.size, 0);

  const addFiles = async (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    if (list.length === 0) return;

    setErrorMessage(undefined);
    setResult(null);
    setIsAdding(true);

    const accepted: MergeFile[] = [];

    for (const file of list) {
      const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
      if (!isPdf) {
        setErrorMessage(`"${file.name}" bukan file PDF.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setErrorMessage(`"${file.name}" melebihi batas 50 MB.`);
        continue;
      }

      try {
        const pageCount = await getPdfPageCount(file);
        accepted.push({
          id: `merge_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          file,
          pageCount,
        });
      } catch {
        setErrorMessage(`Gagal membaca "${file.name}". File mungkin rusak atau terkunci.`);
      }
    }

    if (accepted.length > 0) {
      setFiles((prev) => [...prev, ...accepted]);
    }
    setIsAdding(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
    if (event.dataTransfer.files.length > 0) {
      void addFiles(event.dataTransfer.files);
    }
  };

  const moveFile = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    setFiles((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setResult(null);
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((item) => item.id !== id));
    setResult(null);
    setErrorMessage(undefined);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setErrorMessage('Tambahkan minimal 2 file PDF untuk digabungkan.');
      return;
    }

    setIsMerging(true);
    setErrorMessage(undefined);
    setResult(null);
    setMergeMessage('Menyiapkan penggabungan...');

    try {
      const { bytes, pageCount } = await mergePdfFiles(
        files.map((item) => item.file),
        (progress) => {
          setMergeMessage(`Menggabungkan ${progress.fileName} (${progress.current}/${progress.total})...`);
        },
      );

      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const fileName = `kang-pdf-gabungan-${new Date().toISOString().slice(0, 10)}.pdf`;

      setResult({
        blob,
        fileName,
        sizeBytes: blob.size,
        pageCount,
      });
      setMergeMessage('');
      downloadBlob(blob, fileName);
    } catch (error: any) {
      console.error(error);
      setErrorMessage(error?.message || 'Gagal menggabungkan file PDF.');
      setMergeMessage('');
    } finally {
      setIsMerging(false);
    }
  };

  const resetWorkspace = () => {
    setFiles([]);
    setResult(null);
    setErrorMessage(undefined);
    setMergeMessage('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="hero-grid merge-grid">
      <section className="hero-copy">
        <div className="ocr-badge">📎 GABUNG FILE PDF</div>
        <h1 className="hero-title">
          Satukan Banyak PDF <span className="highlight">Jadi Satu File</span> dengan Rapi
        </h1>
        <p className="hero-subtitle">
          Tambahkan beberapa PDF, atur urutannya, lalu gabungkan menjadi satu dokumen.
          Semua proses berjalan lokal di browser tanpa mengunggah file ke server.
        </p>

        <div className="merge-benefits">
          <span><CheckCircle2 size={15} /> Urutan file bisa diatur</span>
          <span><CheckCircle2 size={15} /> 100% diproses di RAM</span>
          <span><CheckCircle2 size={15} /> Tanpa batas jumlah file</span>
        </div>
      </section>

      <div className="merge-card">
        <div className="floating-sticker">Zero Upload Server</div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="hidden-input"
          onChange={(event) => {
            if (event.target.files) void addFiles(event.target.files);
            event.target.value = '';
          }}
        />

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
          onClick={() => !isAdding && !isMerging && inputRef.current?.click()}
        >
          <div className="dropzone-icon">
            {isAdding ? <Loader2 size={32} className="animate-spin" /> : <UploadCloud size={32} />}
          </div>
          <div>
            <h2 className="dropzone-title">
              {isAdding ? 'Membaca file PDF...' : 'Tarik & Letakkan Beberapa PDF di Sini'}
            </h2>
            <p className="dropzone-subtitle">
              Atau klik untuk memilih banyak file sekaligus (maks. 50 MB per file)
            </p>
          </div>
          <button
            type="button"
            className="brutal-btn btn-sunny"
            onClick={(event) => {
              event.stopPropagation();
              inputRef.current?.click();
            }}
            disabled={isAdding || isMerging}
          >
            <Files size={16} />
            Pilih File PDF
          </button>
        </div>

        {errorMessage && (
          <div className="alert-box alert-error">
            <X size={18} />
            <span>{errorMessage}</span>
          </div>
        )}

        {files.length > 0 && (
          <div className="merge-file-list">
            <div className="merge-list-header">
              <span>Urutan File ({files.length})</span>
              <span>{totalPages} halaman • {formatSize(totalSize)}</span>
            </div>

            {files.map((item, index) => (
              <div key={item.id} className="merge-file-row">
                <span className="merge-file-index">{String(index + 1).padStart(2, '0')}</span>
                <div className="merge-file-info">
                  <span className="merge-file-name" title={item.file.name}>{item.file.name}</span>
                  <span className="merge-file-meta">
                    {item.pageCount} hal • {formatSize(item.file.size)}
                  </span>
                </div>
                <div className="merge-file-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => moveFile(index, -1)}
                    disabled={index === 0 || isMerging}
                    title="Naikkan urutan"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => moveFile(index, 1)}
                    disabled={index === files.length - 1 || isMerging}
                    title="Turunkan urutan"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => removeFile(item.id)}
                    disabled={isMerging}
                    title="Hapus dari daftar"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {mergeMessage && (
          <div className="merge-status">
            <Loader2 size={15} className="animate-spin" />
            <span>{mergeMessage}</span>
          </div>
        )}

        {result && (
          <div className="alert-box alert-success merge-result">
            <CheckCircle2 size={18} />
            <div>
              <strong>PDF berhasil digabungkan.</strong>{' '}
              {result.pageCount} halaman • {formatSize(result.sizeBytes)}
            </div>
            <button
              type="button"
              className="brutal-btn btn-sm"
              onClick={() => downloadBlob(result.blob, result.fileName)}
            >
              <Download size={13} />
              Unduh Lagi
            </button>
          </div>
        )}

        <div className="merge-footer">
          <button
            type="button"
            className="brutal-btn btn-mint merge-action"
            onClick={handleMerge}
            disabled={files.length < 2 || isMerging || isAdding}
          >
            {isMerging ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Menggabungkan...
              </>
            ) : (
              <>
                <Files size={18} />
                Gabungkan {files.length > 0 ? `${files.length} File` : 'PDF'}
              </>
            )}
          </button>

          {files.length > 0 && (
            <button type="button" className="brutal-btn btn-sm" onClick={resetWorkspace} disabled={isMerging}>
              <Trash2 size={13} />
              Kosongkan
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
