import { PDFDocument } from 'pdf-lib';
import type { PageRange } from '../../types';

export async function splitPdfByRanges(
  srcArrayBuffer: ArrayBuffer,
  ranges: PageRange[],
  onProgress?: (current: number, total: number) => void
): Promise<Map<string, Uint8Array>> {
  // Load the source PDF once using a safe slice copy
  const srcDoc = await PDFDocument.load(srcArrayBuffer.slice(0), { ignoreEncryption: true });
  const results = new Map<string, Uint8Array>();

  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i];
    const subDoc = await PDFDocument.create();

    // In pdf-lib page indices are 0-based, copy all arbitrary pages in this group
    const pageIndices = range.pages.map((p) => p - 1);

    const copiedPages = await subDoc.copyPages(srcDoc, pageIndices);
    for (const page of copiedPages) {
      subDoc.addPage(page);
    }

    const pdfBytes = await subDoc.save();
    results.set(range.id, pdfBytes);

    if (onProgress) {
      onProgress(i + 1, ranges.length);
    }
  }

  return results;
}
