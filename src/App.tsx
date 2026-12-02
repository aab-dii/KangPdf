import React, { useState, useMemo, useRef } from 'react';
import { Header } from './components/Header';
import { Dropzone } from './components/Dropzone';
import { MergeWorkspace } from './components/MergeWorkspace';
import { ConvertImagesWorkspace } from './components/ConvertImagesWorkspace';
import { ExtractImagesWorkspace } from './components/ExtractImagesWorkspace';
import { CompressWorkspace } from './components/CompressWorkspace';
import { DocxWorkspace } from './components/DocxWorkspace';
import { DocumentBar } from './components/DocumentBar';
import { PageGrid } from './components/PageGrid';
import { SplitConfigPanel } from './components/SplitConfigPanel';
import { NamingPanel } from './components/NamingPanel';
import { ResultModal } from './components/ResultModal';
import { loadPdfFromArrayBuffer } from './lib/pdf/load';
import { extractTextFromPage } from './lib/pdf/extractText';
import { renderPageThumbnail, renderPageForOcr } from './lib/pdf/renderThumbnail';
import { parsePageRanges, generateEvenRanges } from './lib/pdf/ranges';
import { detectFieldsFromPages } from './lib/naming/detectFields';
import { generateOutputFileItems } from './lib/naming/template';
import { splitPdfByRanges } from './lib/pdf/split';
import { removePdfPages } from './lib/pdf/delete';
import { createZipFromPdfFiles, downloadBlob } from './lib/zip';
import { performOcrOnCanvas, terminateOcrWorker } from './lib/ocr/ocrService';
import type {
  SourceDocument,
  PageInfo,
  SplitModeType,
  PageGroup,
  DetectedField,
  NamingConfig,
  OutputFileItem,
} from './types';
import { Sparkles, Loader2, Tag, LayoutGrid, ShieldCheck, Scissors, Files, Image as ImageIcon, Images, Minimize2, FileText } from 'lucide-react';

export const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<'split' | 'merge' | 'images' | 'extract' | 'compress' | 'docx'>('split');
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});

  const [document, setDocument] = useState<SourceDocument | null>(null);
  const [pages, setPages] = useState<PageInfo[]>([]);
  const [detectedFields, setDetectedFields] = useState<DetectedField[]>([]);
  const pdfProxyRef = useRef<any>(null);

  const [splitMode, setSplitMode] = useState<SplitModeType>('per_page');
  const [rangesInput, setRangesInput] = useState<string>('');

  const [namingConfig, setNamingConfig] = useState<NamingConfig>({
    selectedField: '',
    template: '{Nama}',
    fallbackPattern: 'Tanpa-nama-{halaman}',
    separator: '_',
    maxLength: 120,
  });
  const [customNamesOverride, setCustomNamesOverride] = useState<Record<string, string>>({});

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const [isOcrRunning, setIsOcrRunning] = useState<boolean>(false);
  const [ocrProgressMessage, setOcrProgressMessage] = useState<string>('');

  const [isSplitting, setIsSplitting] = useState<boolean>(false);
  const [splitProgress, setSplitProgress] = useState<number>(0);
  const [completedItems, setCompletedItems] = useState<OutputFileItem[]>([]);
  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [removedPages, setRemovedPages] = useState<number[]>([]);
  const [isExportingWithoutRemoved, setIsExportingWithoutRemoved] = useState<boolean>(false);

  const { parsedRanges, rangesError, uncoveredPages } = useMemo(() => {
    if (!document) {
      return { parsedRanges: [] as PageGroup[], rangesError: undefined, uncoveredPages: [] as number[] };
    }
    if (splitMode === 'per_page') {
      const perPageRanges = generateEvenRanges(document.pageCount, 1, removedPages);
      return { parsedRanges: perPageRanges, rangesError: undefined, uncoveredPages: [] as number[] };
    }
    const parseResult = parsePageRanges(rangesInput, document.pageCount, removedPages);
    return {
      parsedRanges: parseResult.groups,
      rangesError: parseResult.error,
      uncoveredPages: parseResult.uncoveredPages,
    };
  }, [document, splitMode, rangesInput, removedPages]);

  const outputPreviewItems = useMemo(() => {
    if (!document || parsedRanges.length === 0 || rangesError) {
      return [];
    }
    return generateOutputFileItems(parsedRanges, pages, namingConfig, customNamesOverride);
  }, [document, parsedRanges, pages, namingConfig, customNamesOverride, rangesError]);

  const runOcrOnPages = async (targetPages: PageInfo[], proxy: any) => {
    setIsOcrRunning(true);
    const updatedPages = [...targetPages];
    const pagesToScan = updatedPages.filter((p) => !p.hasText && !p.isOcrDone);
    const countToScan = pagesToScan.length === 0 ? updatedPages.length : pagesToScan.length;
    let completedCount = 0;

    try {
      for (let i = 0; i < updatedPages.length; i++) {
        const p = updatedPages[i];
        if (!p.hasText || !p.isOcrDone) {
          completedCount++;
          setOcrProgressMessage(`Memindai OCR Hal ${p.pageNumber} (${completedCount}/${countToScan})...`);
          const pageProxy = await proxy.getPage(p.pageNumber);
          const canvas = await renderPageForOcr(pageProxy, 1400);
          const ocrText = await performOcrOnCanvas(canvas, (pct) => {
            setOcrProgressMessage(`OCR Hal ${p.pageNumber} (${pct}%)...`);
          });
          updatedPages[i] = { ...p, ocrText, isOcrDone: true };
        }
      }
      setPages([...updatedPages]);
      const fields = detectFieldsFromPages(updatedPages);
      setDetectedFields(fields);
      if (fields.length > 0) {
        const topField = fields[0];
        setNamingConfig((prev) => ({
          ...prev,
          selectedField: topField.label,
          template: `{${topField.displayName}}`,
        }));
      }
    } catch (err: any) {
      console.error('OCR Error:', err);
    } finally {
      setIsOcrRunning(false);
      setOcrProgressMessage('');
    }
  };

  const handleManualRunOcr = () => {
    if (pdfProxyRef.current && pages.length > 0) {
      runOcrOnPages(pages, pdfProxyRef.current);
    }
  };

  const processPdfBuffer = async (arrayBuffer: ArrayBuffer, fileName: string, sizeBytes: number) => {
    setIsLoading(true);
    setErrorMessage(undefined);
    setRemovedPages([]);
    setPageRotations({});
    setLoadingProgress(10);
    setLoadingMessage('Membuka file PDF...');

    try {
      const { document: doc, pdfProxy } = await loadPdfFromArrayBuffer(arrayBuffer, fileName, sizeBytes);
      setDocument(doc);
      pdfProxyRef.current = pdfProxy;

      const loadedPages: PageInfo[] = [];
      const total = doc.pageCount;

      for (let p = 1; p <= total; p++) {
        setLoadingMessage(`Mengekstrak teks & thumbnail halaman ${p} dari ${total}...`);
        setLoadingProgress(10 + Math.round((p / total) * 70));
        const pageProxy = await pdfProxy.getPage(p);
        const [text, thumb] = await Promise.all([
          extractTextFromPage(pageProxy),
          renderPageThumbnail(pageProxy),
        ]);
        loadedPages.push({
          pageNumber: p,
          thumbnailUrl: thumb.url,
          text,
          hasText: Boolean(text.trim()),
          width: thumb.width,
          height: thumb.height,
        });
      }

      setPages(loadedPages);
      setLoadingMessage('Menganalisis pola label penamaan otomatis...');
      const fields = detectFieldsFromPages(loadedPages);
      setDetectedFields(fields);

      if (fields.length > 0) {
        const topField = fields[0];
        setNamingConfig((prev) => ({
          ...prev,
          selectedField: topField.label,
          template: `{${topField.displayName}}`,
        }));
      } else {
        setNamingConfig((prev) => ({
          ...prev,
          selectedField: '',
          template: '{Nama}',
        }));
      }

      if (total >= 6) {
        setRangesInput('1, 2, 5 ; 3, 4, 6');
      } else if (total > 2) {
        setRangesInput('1, 2 ; 3');
      } else {
        setRangesInput('1 ; 2');
      }

      setLoadingProgress(100);
      const nonTextPages = loadedPages.filter((p) => !p.hasText);
      if (nonTextPages.length === total) {
        setTimeout(() => {
          runOcrOnPages(loadedPages, pdfProxy);
        }, 300);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Gagal memproses file PDF.');
      setDocument(null);
      setPages([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      await processPdfBuffer(buffer, file.name, file.size);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal membaca file.');
    }
  };

  const handleCustomNameChange = (rangeId: string, newName: string) => {
    setCustomNamesOverride((prev) => ({ ...prev, [rangeId]: newName }));
  };

  const handleTogglePageRemoved = (pageNumber: number) => {
    setRemovedPages((prev) =>
      prev.includes(pageNumber) ? prev.filter((p) => p !== pageNumber) : [...prev, pageNumber]
    );
  };

  const handleClearRemoved = () => setRemovedPages([]);

  const handleRotatePage = (pageNumber: number) => {
    setPageRotations((prev) => {
      const current = prev[pageNumber] || 0;
      return { ...prev, [pageNumber]: (current + 90) % 360 };
    });
  };

  const handleExportWithoutRemoved = async () => {
    if (!document || removedPages.length === 0) return;
    setIsExportingWithoutRemoved(true);
    try {
      const bytes = await removePdfPages(document.arrayBuffer, removedPages, pageRotations);
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
      const base = document.fileName.replace(/\.pdf$/i, '');
      downloadBlob(blob, `${base}-tanpa-${removedPages.length}-halaman.pdf`);
    } catch (e: any) {
      alert(`Gagal membuat PDF bersih: ${e.message}`);
    } finally {
      setIsExportingWithoutRemoved(false);
    }
  };

  const handleStartSplit = async () => {
    if (!document || outputPreviewItems.length === 0 || rangesError) return;
    setIsSplitting(true);
    setSplitProgress(0);
    try {
      const splitByteMap = await splitPdfByRanges(
        document.arrayBuffer,
        parsedRanges,
        pageRotations,
        (current, total) => setSplitProgress(Math.round((current / total) * 100)),
      );
      const finalItems: OutputFileItem[] = outputPreviewItems.map((item) => {
        const bytes = splitByteMap.get(item.id);
        if (bytes) {
          const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
          return { ...item, pdfBlob: blob, sizeBytes: blob.size };
        }
        return item;
      });
      setCompletedItems(finalItems);
      setShowResultModal(true);
    } catch (error: any) {
      console.error('Gagal memisahkan PDF:', error);
      alert(`Terjadi kesalahan saat memisahkan PDF: ${error.message || error}`);
    } finally {
      setIsSplitting(false);
    }
  };

  const handleDownloadAllZip = async () => {
    if (completedItems.length === 0) return;
    setIsZipping(true);
    try {
      const zipFileName = document
        ? `${document.fileName.replace(/\.pdf$/i, '')}-terpisah.zip`
        : 'kang-pdf-hasil-pisah.zip';
      const zipBlob = await createZipFromPdfFiles(completedItems);
      downloadBlob(zipBlob, zipFileName);
    } catch (error: any) {
      console.error(error);
      alert('Gagal membuat file ZIP.');
    } finally {
      setIsZipping(false);
    }
  };

  const handleReset = () => {
    pages.forEach((p) => {
      if (p.thumbnailUrl && p.thumbnailUrl.startsWith('blob:')) {
        URL.revokeObjectURL(p.thumbnailUrl);
      }
    });
    terminateOcrWorker().catch(() => {});
    pdfProxyRef.current = null;
    setDocument(null);
    setPages([]);
    setDetectedFields([]);
    setRangesInput('');
    setCustomNamesOverride({});
    setRemovedPages([]);
    setPageRotations({});
    setCompletedItems([]);
    setShowResultModal(false);
    setErrorMessage(undefined);
  };

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <div className="tool-switcher">
          <button
            type="button"
            className={`tool-tab ${activeTool === 'split' ? 'active' : ''}`}
            onClick={() => setActiveTool('split')}
            disabled={isLoading || isSplitting}
          >
            <Scissors size={16} />
            <span>Pisah &amp; Beri Nama</span>
          </button>
          <button
            type="button"
            className={`tool-tab ${activeTool === 'merge' ? 'active' : ''}`}
            onClick={() => setActiveTool('merge')}
            disabled={isLoading || isSplitting}
          >
            <Files size={16} />
            <span>Gabung PDF</span>
          </button>
          <button
            type="button"
            className={`tool-tab ${activeTool === 'images' ? 'active' : ''}`}
            onClick={() => setActiveTool('images')}
            disabled={isLoading || isSplitting}
          >
            <ImageIcon size={16} />
            <span>PDF ke Gambar</span>
          </button>
          <button
            type="button"
            className={`tool-tab ${activeTool === 'extract' ? 'active' : ''}`}
            onClick={() => setActiveTool('extract')}
            disabled={isLoading || isSplitting}
          >
            <Images size={16} />
            <span>Ekstrak Gambar</span>
          </button>
          <button
            type="button"
            className={`tool-tab ${activeTool === 'compress' ? 'active' : ''}`}
            onClick={() => setActiveTool('compress')}
            disabled={isLoading || isSplitting}
          >
            <Minimize2 size={16} />
            <span>Kompres PDF</span>
          </button>
          <button
            type="button"
            className={`tool-tab ${activeTool === 'docx' ? 'active' : ''}`}
            onClick={() => setActiveTool('docx')}
            disabled={isLoading || isSplitting}
          >
            <FileText size={16} />
            <span>PDF ke DOCX</span>
          </button>
        </div>

        {activeTool === 'merge' && <MergeWorkspace />}
        {activeTool === 'images' && <ConvertImagesWorkspace />}
        {activeTool === 'extract' && <ExtractImagesWorkspace />}
        {activeTool === 'compress' && <CompressWorkspace />}
        {activeTool === 'docx' && <DocxWorkspace />}

        {activeTool === 'split' && !document && !isLoading && (
          <div className="hero-grid">
            <section className="hero-copy">
              <div className="ocr-badge">⚡ OCR &amp; DETEKSI LABEL OTOMATIS</div>
              <h1 className="hero-title">
                Pisah &amp; Beri Nama File PDF <span className="highlight">Secara Otomatis</span> dari Isinya
              </h1>
              <p className="hero-subtitle">
                Mendukung dokumen digital maupun hasil scan / foto kamera (OCR). Kelompokkan halaman bebas (misal 1, 2, 5 jadi 1 file &amp; sisanya file ke-2) dengan cepat.
              </p>
            </section>
            <Dropzone
              onFileSelected={handleFileSelected}
              isLoading={isLoading}
              errorMessage={errorMessage}
            />
          </div>
        )}

        {activeTool === 'split' && !document && !isLoading && (
          <section className="features-section" id="fitur-utama">
            <div className="features-header">
              <h2 className="features-title">Bukan sekadar pemotong PDF biasa</h2>
              <span className="features-subtitle">Dirancang untuk administrasi &amp; dokumen sensitif</span>
            </div>
            <div className="features-grid">
              <div className="feature-card">
                <div>
                  <div className="feature-icon" style={{ background: 'var(--periwinkle)' }}>
                    <Tag size={20} />
                  </div>
                  <h3>Deteksi Label Otomatis</h3>
                  <p>
                    Mendeteksi label seperti <code>Nama:</code>, <code>NIK:</code>, atau nomor faktur secara cerdas dari isi teks halaman.
                  </p>
                </div>
                <div className="feature-index">01 / Smart Rename</div>
              </div>
              <div className="feature-card">
                <div>
                  <div className="feature-icon" style={{ background: 'var(--tealbox)' }}>
                    <LayoutGrid size={20} />
                  </div>
                  <h3>Mode Fleksibel</h3>
                  <p>
                    Pisahkan 1 halaman menjadi 1 file, atau bagi berdasarkan rentang halaman khusus (misal rapor 3 halaman/siswa).
                  </p>
                </div>
                <div className="feature-index">02 / Custom Range &amp; OCR</div>
              </div>
              <div className="feature-card" id="privasi">
                <div>
                  <div className="feature-icon" style={{ background: 'var(--sunnysoft)' }}>
                    <ShieldCheck size={20} />
                  </div>
                  <h3>Privasi 100% Terjaga</h3>
                  <p>
                    Seluruh berkas diproses di RAM peramban Anda. Dokumen sensitif tidak pernah diunggah ke server manapun.
                  </p>
                </div>
                <div className="feature-index">03 / Offline-Capable</div>
              </div>
            </div>
          </section>
        )}

        {activeTool === 'split' && isLoading && (
          <div className="panel-card" style={{ maxWidth: 600, margin: '60px auto', textAlign: 'center', padding: 40 }}>
            <Loader2 size={44} className="animate-spin" style={{ color: 'var(--ink)', margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 8 }}>Memproses Dokumen</h3>
            <p style={{ color: '#52525b', fontSize: '0.9rem' }}>{loadingMessage}</p>
            <div className="progress-container">
              <div className="progress-bar-fill" style={{ width: `${loadingProgress}%` }} />
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{loadingProgress}%</span>
          </div>
        )}

        {activeTool === 'split' && document && !isLoading && (
          <div>
            <DocumentBar document={document} onReset={handleReset} />
            <PageGrid
              pages={pages}
              onRunOcrAll={handleManualRunOcr}
              isOcrRunning={isOcrRunning}
              ocrProgressMessage={ocrProgressMessage}
              removedPages={removedPages}
              onTogglePageRemoved={handleTogglePageRemoved}
              onClearRemoved={handleClearRemoved}
              onExportWithoutRemoved={handleExportWithoutRemoved}
              isExportingWithoutRemoved={isExportingWithoutRemoved}
              pageRotations={pageRotations}
              onRotatePage={handleRotatePage}
            />
            <div className="controls-grid" style={{ marginBottom: 32 }}>
              <SplitConfigPanel
                totalPages={document.pageCount}
                mode={splitMode}
                onModeChange={setSplitMode}
                rangesInput={rangesInput}
                onRangesInputChange={setRangesInput}
                parsedRanges={parsedRanges}
                rangesError={rangesError}
                uncoveredPages={uncoveredPages}
                removedPages={removedPages}
              />
              <NamingPanel
                fields={detectedFields}
                config={namingConfig}
                onConfigChange={setNamingConfig}
                outputItems={outputPreviewItems}
                customNamesOverride={customNamesOverride}
                onCustomNameChange={handleCustomNameChange}
              />
            </div>
            <div className="panel-card action-card">
              <button
                type="button"
                className="brutal-btn btn-mint"
                style={{ minWidth: 280, padding: 14, fontSize: '0.875rem' }}
                disabled={isSplitting || Boolean(rangesError) || outputPreviewItems.length === 0}
                onClick={handleStartSplit}
              >
                {isSplitting ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>Memisahkan ({splitProgress}%)...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={20} />
                    <span>Pisah &amp; Beri Nama Sekarang ({outputPreviewItems.length} File)</span>
                  </>
                )}
              </button>
              <span className="action-note">
                Hasil langsung dapat diunduh sebagai file ZIP atau berkas PDF satuan
              </span>
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <span><strong>Kang PDF</strong> &bull; Alat Dokumen Lokal Tanpa Server</span>
        <span>Dibuat untuk kerja cepat &amp; aman</span>
      </footer>

      {showResultModal && (
        <ResultModal
          items={completedItems}
          isZipping={isZipping}
          onDownloadAllZip={handleDownloadAllZip}
          onReset={handleReset}
          onClose={() => setShowResultModal(false)}
        />
      )}
    </div>
  );
};

export default App;
