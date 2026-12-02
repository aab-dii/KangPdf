import React, { useState } from 'react';
import { CheckCircle2, Download, Loader2, Minimize2 } from 'lucide-react';
import { ToolIntro } from './ToolIntro';
import { ToolPanel } from './ToolPanel';
import { MAX_FILE_SIZE_BYTES } from '../lib/pdf/load';
import { getPdfPageCount } from '../lib/pdf/merge';
import { compressPdfFile } from '../lib/pdf/compress';
import { downloadBlob } from '../lib/zip';

interface ResultState {
  blob: Blob;
  fileName: string;
  originalSize: number;
  finalSize: number;
  pageCount: number;
}

const formatSize = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const CompressWorkspace: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [fileMeta, setFileMeta] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [isReading, setIsReading] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [progress, setProgress] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [result, setResult] = useState<ResultState | null>(null);

  const busy = isReading || isCompressing;

  const handleFileSelected = async (picked: File) => {
    setErrorMessage(undefined);
    setResult(null);
    if (!picked.name.toLowerCase().endsWith('.pdf') && picked.type !== 'application/pdf') {
      setErrorMessage('Format file tidak valid. Pilih file PDF (.pdf).');
      return;
    }
    if (picked.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage('Ukuran file melebihi batas 50 MB.');
      return;
    }

    setIsReading(true);
    try {
      const count = await getPdfPageCount(picked);
      setFile(picked);
      setPageCount(count);
      setFileMeta(`${count} halaman • ${formatSize(picked.size)}`);
    } catch (error: any) {
      setErrorMessage(error?.message || 'Gagal membaca file PDF.');
      setFile(null);
    } finally {
      setIsReading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPageCount(0);
    setFileMeta('');
    setResult(null);
    setErrorMessage(undefined);
    setProgress('');
  };

  const handleCompress = async () => {
    if (!file) return;
    setIsCompressing(true);
    setErrorMessage(undefined);
    setResult(null);
    setProgress('Memuat dokumen PDF...');

    try {
      const buffer = await file.arrayBuffer();
      const output = await compressPdfFile(buffer, (message) => setProgress(message));
      const useCompressed = output.compressedSize < output.originalSize;
      const finalBytes = useCompressed ? output.bytes : new Uint8Array(buffer.slice(0));
      const blob = new Blob([finalBytes as BlobPart], { type: 'application/pdf' });
      const baseName = file.name.replace(/\.pdf$/i, '');
      const fileName = `${baseName}-kompres.pdf`;

      downloadBlob(blob, fileName);
      setResult({
        blob,
        fileName,
        originalSize: output.originalSize,
        finalSize: blob.size,
        pageCount,
      });
      setProgress('');
    } catch (error: any) {
      setErrorMessage(error?.message || 'Gagal mengompres PDF.');
      setProgress('');
    } finally {
      setIsCompressing(false);
    }
  };

  const reduction = result && result.originalSize > 0
    ? Math.max(0, Math.round((1 - result.finalSize / result.originalSize) * 100))
    : 0;

  return (
    <div className="hero-grid merge-grid">
      <ToolIntro
        badge="📦 KOMPRES PDF"
        title={<>Perkecil Ukuran PDF <span className="highlight">Tanpa Server</span></>}
        description="Optimalkan struktur internal dan hapus metadata yang tidak perlu. Teks dan gambar tetap utuh, siap diunduh langsung dari browser."
        benefits={['Struktur objek dioptimalkan', 'Metadata dibersihkan', '100% lokal di browser']}
      />

      <ToolPanel
        file={file}
        fileMeta={fileMeta}
        onFileSelected={handleFileSelected}
        onClear={handleClear}
        isBusy={busy}
        errorMessage={errorMessage}
        sticker="Optimasi Lokal"
        dropTitle="Tarik & Letakkan PDF yang Ingin Dikompres"
        dropSubtitle="Atau klik untuk memilih file PDF (maks. 50 MB)"
        buttonLabel="Pilih File PDF"
      >
        <p className="tool-note">
          Kompresi berfokus pada optimasi struktur PDF. Jika ukuran tidak dapat diperkecil,
          file asli akan diunduh agar kualitas tetap aman.
        </p>

        {progress && (
          <div className="merge-status">
            <Loader2 size={15} className="animate-spin" />
            <span>{progress}</span>
          </div>
        )}

        {result && (
          <div className="alert-box alert-success merge-result">
            <CheckCircle2 size={18} />
            <div>
              <strong>PDF selesai dioptimalkan.</strong>{' '}
              {formatSize(result.originalSize)} → {formatSize(result.finalSize)}
              {reduction > 0 ? ` (${reduction}% lebih kecil)` : ' (ukuran tidak berubah signifikan)'}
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
            onClick={handleCompress}
            disabled={!file || busy}
          >
            {isCompressing ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Mengompres...
              </>
            ) : (
              <>
                <Minimize2 size={18} />
                Kompres PDF
              </>
            )}
          </button>
        </div>
      </ToolPanel>
    </div>
  );
};
