import React, { useState, useMemo, useRef } from 'react';
import { Header } from './components/Header';
import { Dropzone } from './components/Dropzone';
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
import { createZipFromPdfFiles, downloadBlob } from './lib/zip';
import { createSamplePdfDocument } from './lib/pdf/sampleDoc';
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
import { Sparkles, Loader2 } from 'lucide-react';

export const App: React.FC = () => {
  // 1. Document & Page State
  const [document, setDocument] = useState<SourceDocument | null>(null);
  const [pages, setPages] = useState<PageInfo[]>([]);
  const [detectedFields, setDetectedFields] = useState<DetectedField[]>([]);
  const pdfProxyRef = useRef<any>(null);

  // 2. Splitting Configuration
  const [splitMode, setSplitMode] = useState<SplitModeType>('per_page');
  const [rangesInput, setRangesInput] = useState<string>('');

  // 3. Naming Configuration
  const [namingConfig, setNamingConfig] = useState<NamingConfig>({
    selectedField: '',
    template: '{Nama}',
    fallbackPattern: 'Tanpa-nama-{halaman}',
    separator: '_',
    maxLength: 120,
  });
  const [customNamesOverride, setCustomNamesOverride] = useState<Record<string, string>>({});

  // 4. Processing State
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  // 5. OCR State
  const [isOcrRunning, setIsOcrRunning] = useState<boolean>(false);
  const [ocrProgressMessage, setOcrProgressMessage] = useState<string>('');

  // 6. Output and Export State
  const [isSplitting, setIsSplitting] = useState<boolean>(false);
  const [splitProgress, setSplitProgress] = useState<number>(0);
  const [completedItems, setCompletedItems] = useState<OutputFileItem[]>([]);
  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);

  // Compute active ranges / groups based on mode
  const { parsedRanges, rangesError, uncoveredPages } = useMemo(() => {
    if (!document) {
      return { parsedRanges: [] as PageGroup[], rangesError: undefined, uncoveredPages: [] as number[] };
    }

    if (splitMode === 'per_page') {
      const perPageRanges = generateEvenRanges(document.pageCount, 1);
      return { parsedRanges: perPageRanges, rangesError: undefined, uncoveredPages: [] as number[] };
    }

    // Custom ranges mode (supports arbitrary groups like 1, 2, 5 ; 3, 4, 6)
    const parseResult = parsePageRanges(rangesInput, document.pageCount);
    return {
      parsedRanges: parseResult.groups,
      rangesError: parseResult.error,
      uncoveredPages: parseResult.uncoveredPages,
    };
  }, [document, splitMode, rangesInput]);

  // Compute live output files preview
  const outputPreviewItems = useMemo(() => {
    if (!document || parsedRanges.length === 0 || rangesError) {
      return [];
    }
    return generateOutputFileItems(parsedRanges, pages, namingConfig, customNamesOverride);
  }, [document, parsedRanges, pages, namingConfig, customNamesOverride, rangesError]);

  // OCR Execution for scanned pages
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

          updatedPages[i] = {
            ...p,
            ocrText,
            isOcrDone: true,
          };
        }
      }

      setPages([...updatedPages]);

      // Re-detect fields with OCR data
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

  // Handle PDF file loading & extraction
  const processPdfBuffer = async (arrayBuffer: ArrayBuffer, fileName: string, sizeBytes: number) => {
    setIsLoading(true);
    setErrorMessage(undefined);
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

      // Detect fields from digital text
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

      // Default custom range: "1, 2, 5 ; 3, 4, 6" example if total >= 6, else "1-2 ; 3"
      if (total >= 6) {
        setRangesInput(`1, 2, 5 ; 3, 4, 6`);
      } else if (total > 2) {
        setRangesInput(`1, 2 ; 3`);
      } else {
        setRangesInput(`1 ; 2`);
      }

      setLoadingProgress(100);

      // Cek apakah dokumen ini adalah scan foto tanpa teks sama sekali
      const nonTextPages = loadedPages.filter((p) => !p.hasText);
      if (nonTextPages.length === total) {
        // Otomatis jalankan OCR jika 100% halaman adalah scan/foto!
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

  const handleLoadSample = async () => {
    try {
      setIsLoading(true);
      setLoadingMessage('Menyiapkan dokumen contoh (5 slip gaji)...');
      const sample = await createSamplePdfDocument();
      await processPdfBuffer(sample.arrayBuffer, sample.fileName, sample.arrayBuffer.byteLength);
    } catch (err: any) {
      setErrorMessage('Gagal memuat dokumen sampel.');
      setIsLoading(false);
    }
  };

  const handleCustomNameChange = (rangeId: string, newName: string) => {
    setCustomNamesOverride((prev) => ({
      ...prev,
      [rangeId]: newName,
    }));
  };

  // Execute PDF Splitting
  const handleStartSplit = async () => {
    if (!document || outputPreviewItems.length === 0 || rangesError) {
      return;
    }

    setIsSplitting(true);
    setSplitProgress(0);

    try {
      // Split using pdf-lib supporting arbitrary page groups
      const splitByteMap = await splitPdfByRanges(
        document.arrayBuffer,
        parsedRanges,
        (current, total) => {
          setSplitProgress(Math.round((current / total) * 100));
        }
      );

      // Attach blobs to completed items
      const finalItems: OutputFileItem[] = outputPreviewItems.map((item) => {
        const bytes = splitByteMap.get(item.id);
        if (bytes) {
          const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
          return {
            ...item,
            pdfBlob: blob,
            sizeBytes: blob.size,
          };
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

  // Download all as ZIP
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

  // Full state reset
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
    setCompletedItems([]);
    setShowResultModal(false);
    setErrorMessage(undefined);
  };

  return (
    <div className="app-container">
      <Header />

      {/* Hero Welcome banner when no doc is loaded */}
      {!document && !isLoading && (
        <section className="hero-section">
          <h2 className="hero-title">
            Pisah & Beri Nama File PDF <br />
            <span className="gradient-text">Secara Otomatis dari Isinya</span>
          </h2>
          <p className="hero-subtitle">
            Mendukung dokumen digital maupun <strong>hasil scan / foto kamera (OCR)</strong>. 
            Kelompokkan halaman bebas (misal <code>1, 2, 5</code> jadi 1 file & sisanya file ke-2) dengan cepat.
          </p>
        </section>
      )}

      {/* Loading overlay for initial document parsing */}
      {isLoading && (
        <div className="glass-card" style={{ maxWidth: 600, margin: '60px auto', textAlign: 'center', padding: 40 }}>
          <Loader2 size={44} className="animate-spin" style={{ color: 'var(--primary)', margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>Memproses Dokumen</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{loadingMessage}</p>
          <div className="progress-container">
            <div className="progress-bar-fill" style={{ width: `${loadingProgress}%` }} />
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{loadingProgress}%</span>
        </div>
      )}

      {/* Step 1: Upload Dropzone */}
      {!document && !isLoading && (
        <Dropzone
          onFileSelected={handleFileSelected}
          onLoadSample={handleLoadSample}
          isLoading={isLoading}
          errorMessage={errorMessage}
        />
      )}

      {/* When Document is Loaded */}
      {document && !isLoading && (
        <main>
          {/* Document Summary Bar */}
          <DocumentBar document={document} onReset={handleReset} />

          {/* Page Thumbnails Carousel with OCR indicator */}
          <PageGrid
            pages={pages}
            onRunOcrAll={handleManualRunOcr}
            isOcrRunning={isOcrRunning}
            ocrProgressMessage={ocrProgressMessage}
          />

          {/* Splitting and Naming Controls Grid */}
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

          {/* Action Footer CTA */}
          <div
            className="glass-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 28,
              textAlign: 'center',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              background: 'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.1) 0%, rgba(17, 24, 39, 0.8) 100%)',
            }}
          >
            <button
              type="button"
              className="btn btn-primary btn-lg pulse-glow"
              style={{ minWidth: 280 }}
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
                  <span>Pisah & Beri Nama Sekarang ({outputPreviewItems.length} File)</span>
                </>
              )}
            </button>

            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 10 }}>
              Hasil langsung dapat diunduh sebagai file ZIP atau berkas PDF satuan
            </span>
          </div>
        </main>
      )}

      {/* Result Modal */}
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
