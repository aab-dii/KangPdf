import React, { useState } from 'react';
import { CheckCircle2, Download, Image as ImageIcon, Loader2 } from 'lucide-react';
import { ToolIntro } from './ToolIntro';
import { ToolPanel } from './ToolPanel';
import { loadPdfFile, MAX_FILE_SIZE_BYTES } from '../lib/pdf/load';
import { convertPdfToImages, type ImageFormat } from '../lib/pdf/toImages';
import { downloadBlob } from '../lib/zip';

interface ResultState {
  blob: Blob;
  fileName: string;
  isZip: boolean;
  pageCount: number;
}

const formatSize = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const ConvertImagesWorkspace: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [fileMeta, setFileMeta] = useState('');
  const [format, setFormat] = useState<ImageFormat>('jpeg');
  const [isReading, setIsReading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [result, setResult] = useState<ResultState | null>(null);

  const busy = isReading || isConverting;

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
      const { document, pdfProxy } = await loadPdfFile(picked);
      setFile(picked);
      setFileMeta(`${document.pageCount} halaman • ${formatSize(picked.size)}`);
      if (typeof (pdfProxy as any).destroy === 'function') {
        await (pdfProxy as any).destroy();
      }
    } catch (error: any) {
      setErrorMessage(error?.message || 'Gagal membaca file PDF.');
      setFile(null);
    } finally {
      setIsReading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setFileMeta('');
    setResult(null);
    setErrorMessage(undefined);
    setProgress('');
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsConverting(true);
    setErrorMessage(undefined);
    setResult(null);
    setProgress('Menyiapkan konversi...');

    try {
      const output = await convertPdfToImages(
        file,
        { format, quality: 0.86, targetSize: 1600 },
        (message) => setProgress(message),
      );
      downloadBlob(output.blob, output.fileName);
      setResult({
        blob: output.blob,
        fileName: output.fileName,
        isZip: output.isZip,
        pageCount: output.pageCount,
      });
      setProgress('');
    } catch (error: any) {
      setErrorMessage(error?.message || 'Gagal mengonversi PDF ke gambar.');
      setProgress('');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="hero-grid merge-grid">
      <ToolIntro
        badge="🖼️ PDF KE GAMBAR"
        title={<>Ubah Setiap Halaman PDF <span className="highlight">Jadi Gambar</span></>}
        description="Konversi halaman PDF menjadi file JPG atau PNG dengan resolusi tajam. Hasil banyak halaman otomatis dikemas dalam ZIP."
        benefits={['Format JPG & PNG', 'Resolusi 1600px', 'Tanpa upload server']}
      />

      <ToolPanel
        file={file}
        fileMeta={fileMeta}
        onFileSelected={handleFileSelected}
        onClear={handleClear}
        isBusy={busy}
        errorMessage={errorMessage}
        sticker="Render Lokal"
        dropTitle="Tarik & Letakkan PDF untuk Dijadikan Gambar"
        dropSubtitle="Atau klik untuk memilih file PDF (maks. 50 MB)"
        buttonLabel="Pilih File PDF"
      >
        <div>
          <span className="input-label">Format Gambar</span>
          <div className="chips-group" style={{ marginTop: 0 }}>
            <button
              type="button"
              className={`chip ${format === 'jpeg' ? 'active' : ''}`}
              onClick={() => setFormat('jpeg')}
              disabled={isConverting}
            >
              JPG
            </button>
            <button
              type="button"
              className={`chip ${format === 'png' ? 'active' : ''}`}
              onClick={() => setFormat('png')}
              disabled={isConverting}
            >
              PNG
            </button>
          </div>
          <p className="tool-note">Halaman dirender hingga sisi terpanjang 1600px.</p>
        </div>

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
              <strong>{result.pageCount} gambar berhasil dibuat.</strong>{' '}
              {result.isZip ? 'Diunduh sebagai ZIP.' : 'Diunduh sebagai gambar.'}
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
            onClick={handleConvert}
            disabled={!file || busy}
          >
            {isConverting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Mengonversi...
              </>
            ) : (
              <>
                <ImageIcon size={18} />
                Konversi ke {format === 'png' ? 'PNG' : 'JPG'}
              </>
            )}
          </button>
        </div>
      </ToolPanel>
    </div>
  );
};
