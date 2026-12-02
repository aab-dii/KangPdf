import React, { useState } from 'react';
import { CheckCircle2, Download, FileText, Loader2 } from 'lucide-react';
import { ToolIntro } from './ToolIntro';
import { ToolPanel } from './ToolPanel';
import { loadPdfFile, MAX_FILE_SIZE_BYTES } from '../lib/pdf/load';
import { extractTextFromPage } from '../lib/pdf/extractText';
import { convertPagesToDocx, type DocxPage } from '../lib/pdf/toDocx';
import { downloadBlob } from '../lib/zip';

interface ResultState {
  blob: Blob;
  fileName: string;
  pageCount: number;
}

const formatSize = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const DocxWorkspace: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [fileMeta, setFileMeta] = useState('');
  const [pages, setPages] = useState<DocxPage[]>([]);
  const [isReading, setIsReading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [result, setResult] = useState<ResultState | null>(null);

  const busy = isReading || isConverting;

  const handleFileSelected = async (picked: File) => {
    setErrorMessage(undefined);
    setResult(null);
    setPages([]);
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
      const extracted: DocxPage[] = [];

      for (let p = 1; p <= document.pageCount; p++) {
        setProgress(`Mengekstrak teks halaman ${p}/${document.pageCount}...`);
        const pageProxy = await pdfProxy.getPage(p);
        const text = await extractTextFromPage(pageProxy);
        extracted.push({ pageNumber: p, text });
      }

      setFile(picked);
      setPages(extracted);
      setFileMeta(`${document.pageCount} halaman • ${formatSize(picked.size)}`);
      setProgress('');
      if (typeof (pdfProxy as any).destroy === 'function') {
        await (pdfProxy as any).destroy();
      }
    } catch (error: any) {
      setErrorMessage(error?.message || 'Gagal membaca file PDF.');
      setFile(null);
      setProgress('');
    } finally {
      setIsReading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setPages([]);
    setFileMeta('');
    setResult(null);
    setErrorMessage(undefined);
    setProgress('');
  };

  const handleConvert = async () => {
    if (!file || pages.length === 0) return;
    setIsConverting(true);
    setErrorMessage(undefined);
    setResult(null);
    setProgress('Menyiapkan dokumen Word...');

    try {
      const blob = await convertPagesToDocx(pages, file.name, (message) => setProgress(message));
      const fileName = `${file.name.replace(/\.pdf$/i, '')}.docx`;
      downloadBlob(blob, fileName);
      setResult({
        blob,
        fileName,
        pageCount: pages.length,
      });
      setProgress('');
    } catch (error: any) {
      setErrorMessage(error?.message || 'Gagal mengonversi PDF ke DOCX.');
      setProgress('');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="hero-grid merge-grid">
      <ToolIntro
        badge="📝 PDF KE DOCX"
        title={<>Ubah PDF Menjadi <span className="highlight">Dokumen Word</span></>}
        description="Ekstrak teks digital dari PDF dan susun menjadi file DOCX yang bisa diedit di Microsoft Word atau Google Docs."
        benefits={['Teks per halaman', 'Bisa diedit di Word', 'Tanpa upload server']}
      />

      <ToolPanel
        file={file}
        fileMeta={fileMeta}
        onFileSelected={handleFileSelected}
        onClear={handleClear}
        isBusy={busy}
        errorMessage={errorMessage}
        sticker="Konversi Lokal"
        dropTitle="Tarik & Letakkan PDF untuk Dijadikan DOCX"
        dropSubtitle="Atau klik untuk memilih file PDF (maks. 50 MB)"
        buttonLabel="Pilih File PDF"
      >
        <p className="tool-note">
          Konversi memakai teks digital yang tertanam di PDF. Halaman hasil scan tanpa teks
          akan diberi placeholder dan dapat diproses lewat OCR pada mode pemisahan.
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
              <strong>DOCX berhasil dibuat.</strong> {result.pageCount} halaman siap diedit.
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
            disabled={!file || busy || pages.length === 0}
          >
            {isConverting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Mengonversi...
              </>
            ) : (
              <>
                <FileText size={18} />
                Konversi ke DOCX
              </>
            )}
          </button>
        </div>
      </ToolPanel>
    </div>
  );
};
