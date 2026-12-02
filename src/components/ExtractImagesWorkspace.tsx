import React, { useState } from 'react';
import JSZip from 'jszip';
import { CheckCircle2, Download, Images, Loader2 } from 'lucide-react';
import { ToolIntro } from './ToolIntro';
import { ToolPanel } from './ToolPanel';
import { MAX_FILE_SIZE_BYTES } from '../lib/pdf/load';
import { getPdfPageCount } from '../lib/pdf/merge';
import { extractImagesFromPdf } from '../lib/pdf/extractImages';
import { downloadBlob } from '../lib/zip';

interface ResultState {
  blob: Blob;
  fileName: string;
  imageCount: number;
  skipped: number;
  isZip: boolean;
}

const formatSize = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const ExtractImagesWorkspace: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [fileMeta, setFileMeta] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [progress, setProgress] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [result, setResult] = useState<ResultState | null>(null);

  const busy = isReading || isExtracting;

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
    setFileMeta('');
    setResult(null);
    setErrorMessage(undefined);
    setProgress('');
  };

  const handleExtract = async () => {
    if (!file) return;
    setIsExtracting(true);
    setErrorMessage(undefined);
    setResult(null);
    setProgress('Memindai aset gambar...');

    try {
      const output = await extractImagesFromPdf(file, (message) => setProgress(message));

      if (output.images.length === 0) {
        setErrorMessage('Tidak ditemukan gambar tertanam yang dapat diekstrak pada PDF ini.');
        setProgress('');
        return;
      }

      const baseName = file.name.replace(/\.pdf$/i, '');
      let blob: Blob;
      let fileName: string;
      let isZip = false;

      if (output.images.length === 1) {
        blob = output.images[0].blob;
        fileName = output.images[0].name;
      } else {
        const zip = new JSZip();
        for (const image of output.images) {
          zip.file(image.name, image.blob);
        }
        setProgress('Membuat file ZIP...');
        blob = await zip.generateAsync(
          { type: 'blob', compression: 'STORE' },
          (metadata) => setProgress(`Membuat ZIP (${Math.round(metadata.percent)}%)...`),
        );
        fileName = `${baseName}-gambar.zip`;
        isZip = true;
      }

      downloadBlob(blob, fileName);
      setResult({
        blob,
        fileName,
        imageCount: output.images.length,
        skipped: output.skipped,
        isZip,
      });
      setProgress('');
    } catch (error: any) {
      setErrorMessage(error?.message || 'Gagal mengekstrak gambar dari PDF.');
      setProgress('');
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="hero-grid merge-grid">
      <ToolIntro
        badge="🖼️ EKSTRAK GAMBAR"
        title={<>Ambil Gambar <span className="highlight">Tertanam</span> dari PDF</>}
        description="Pindai dan ekstrak aset gambar di dalam PDF. Gambar JPEG disimpan langsung, gambar terkompresi dikonversi ke PNG."
        benefits={['JPG & PNG otomatis', 'Nama per halaman', 'Tanpa upload server']}
      />

      <ToolPanel
        file={file}
        fileMeta={fileMeta}
        onFileSelected={handleFileSelected}
        onClear={handleClear}
        isBusy={busy}
        errorMessage={errorMessage}
        sticker="Ekstraksi Lokal"
        dropTitle="Tarik & Letakkan PDF untuk Diambil Gambarnya"
        dropSubtitle="Atau klik untuk memilih file PDF (maks. 50 MB)"
        buttonLabel="Pilih File PDF"
      >
        <p className="tool-note">
          Hasil ekstraksi mempertahankan gambar asli. Jika ada beberapa gambar, semua file
          dikemas dalam ZIP dengan nama berdasarkan halaman.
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
              <strong>{result.imageCount} gambar berhasil diekstrak.</strong>{' '}
              {result.isZip ? 'Diunduh sebagai ZIP.' : 'Diunduh sebagai gambar.'}
              {result.skipped > 0 ? ` ${result.skipped} aset dilewati.` : ''}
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
            onClick={handleExtract}
            disabled={!file || busy}
          >
            {isExtracting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Mengekstrak...
              </>
            ) : (
              <>
                <Images size={18} />
                Ekstrak Semua Gambar
              </>
            )}
          </button>
        </div>
      </ToolPanel>
    </div>
  );
};
