import JSZip from 'jszip';
import type { OutputFileItem } from '../types';

export async function createZipFromPdfFiles(
  items: OutputFileItem[],
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const zip = new JSZip();

  for (const item of items) {
    if (item.pdfBlob) {
      const fileName = item.finalName.endsWith('.pdf') ? item.finalName : `${item.finalName}.pdf`;
      zip.file(fileName, item.pdfBlob);
    }
  }

  const content = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    },
    (metadata) => {
      if (onProgress) {
        onProgress(Math.round(metadata.percent));
      }
    }
  );

  return content;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
