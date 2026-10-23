import { pdfjsLib } from './pdfjsConfig';
import type { SourceDocument } from '../../types';

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB
export const MAX_PAGE_COUNT = 300;

export interface LoadPdfResult {
  document: SourceDocument;
  pdfProxy: any;
}

export async function loadPdfFile(file: File): Promise<LoadPdfResult> {
  // 1. Validation
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    throw new Error('Format file tidak valid. Harap pilih file dengan format PDF (.pdf).');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `Ukuran file terlalu besar (${(file.size / (1024 * 1024)).toFixed(1)} MB). Batas maksimum adalah 50 MB.`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  return loadPdfFromArrayBuffer(arrayBuffer, file.name, file.size);
}

export async function loadPdfFromArrayBuffer(
  arrayBuffer: ArrayBuffer,
  fileName: string,
  sizeBytes: number
): Promise<LoadPdfResult> {
  try {
    // Clone arrayBuffer before passing to pdfjs worker to avoid detachment
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer.slice(0)),
      useWorkerFetch: false,
    });

    const pdfProxy = await loadingTask.promise;

    if (pdfProxy.numPages > MAX_PAGE_COUNT) {
      throw new Error(
        `Jumlah halaman (${pdfProxy.numPages}) melebihi batas yang disarankan (${MAX_PAGE_COUNT} halaman).`
      );
    }

    const document: SourceDocument = {
      id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      fileName,
      sizeBytes,
      pageCount: pdfProxy.numPages,
      arrayBuffer: arrayBuffer.slice(0),
    };

    return {
      document,
      pdfProxy,
    };
  } catch (error: any) {
    if (error?.name === 'PasswordException') {
      throw new Error('PDF terenkripsi atau dilindungi kata sandi. Fitur ini belum didukung.');
    }
    throw error;
  }
}
