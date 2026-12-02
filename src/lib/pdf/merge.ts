import { PDFDocument } from 'pdf-lib';

export interface MergeInput {
  file: File;
}

export interface MergeProgress {
  current: number;
  total: number;
  fileName: string;
}

export async function getPdfPageCount(file: File): Promise<number> {
  const buffer = await file.arrayBuffer();
  const doc = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function mergePdfFiles(
  files: File[],
  onProgress?: (progress: MergeProgress) => void,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  if (files.length < 2) {
    throw new Error('Minimal butuh 2 file PDF untuk digabungkan.');
  }

  const merged = await PDFDocument.create();
  let totalPages = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (onProgress) {
      onProgress({ current: i + 1, total: files.length, fileName: file.name });
    }

    const buffer = await file.arrayBuffer();
    let source: PDFDocument;

    try {
      source = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
    } catch {
      throw new Error(`Gagal membaca "${file.name}". Pastikan file PDF valid dan tidak terkunci.`);
    }

    const pageIndices = source.getPageIndices();
    const copiedPages = await merged.copyPages(source, pageIndices);

    for (const page of copiedPages) {
      merged.addPage(page);
    }

    totalPages += pageIndices.length;
  }

  const bytes = await merged.save();
  return { bytes, pageCount: totalPages };
}
