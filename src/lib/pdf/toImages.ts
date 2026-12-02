import JSZip from 'jszip';
import { loadPdfFromArrayBuffer } from './load';

export type ImageFormat = 'jpeg' | 'png';

export interface ConvertImagesOptions {
  format: ImageFormat;
  quality?: number;
  targetSize?: number;
}

export interface ConvertImagesResult {
  blob: Blob;
  fileName: string;
  isZip: boolean;
  pageCount: number;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Gagal membuat gambar dari halaman PDF.'))),
      mime,
      quality,
    );
  });
}

export async function convertPdfToImages(
  file: File,
  options: ConvertImagesOptions,
  onProgress?: (message: string, percent: number) => void,
): Promise<ConvertImagesResult> {
  const buffer = await file.arrayBuffer();
  const { pdfProxy } = await loadPdfFromArrayBuffer(buffer, file.name, file.size);
  const baseName = file.name.replace(/\.pdf$/i, '');
  const extension = options.format === 'png' ? 'png' : 'jpg';
  const mime = options.format === 'png' ? 'image/png' : 'image/jpeg';
  const targetSize = options.targetSize ?? 1600;
  const quality = options.quality ?? 0.86;

  const images: { name: string; blob: Blob }[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= pdfProxy.numPages; pageNumber++) {
      onProgress?.(`Merender halaman ${pageNumber}/${pdfProxy.numPages}...`, Math.round(((pageNumber - 1) / pdfProxy.numPages) * 90));

      const page = await pdfProxy.getPage(pageNumber);
      const viewportInitial = page.getViewport({ scale: 1 });
      const longestSide = Math.max(viewportInitial.width, viewportInitial.height);
      const scale = Math.max(1, Math.min(3, targetSize / longestSide));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('Canvas tidak tersedia di browser ini.');

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: context,
        viewport,
        canvas,
      }).promise;

      const blob = await canvasToBlob(canvas, mime, options.format === 'jpeg' ? quality : undefined);
      images.push({
        name: `${baseName}-hal-${String(pageNumber).padStart(3, '0')}.${extension}`,
        blob,
      });
    }

    if (images.length === 1) {
      onProgress?.('Selesai.', 100);
      return {
        blob: images[0].blob,
        fileName: images[0].name,
        isZip: false,
        pageCount: images.length,
      };
    }

    const zip = new JSZip();
    for (const image of images) {
      zip.file(image.name, image.blob);
    }

    onProgress?.('Membuat file ZIP...', 95);
    const zipBlob = await zip.generateAsync(
      { type: 'blob', compression: 'STORE' },
      (metadata) => onProgress?.(`Membuat ZIP (${Math.round(metadata.percent)}%)...`, 90 + Math.round(metadata.percent / 10)),
    );

    onProgress?.('Selesai.', 100);
    return {
      blob: zipBlob,
      fileName: `${baseName}-gambar.zip`,
      isZip: true,
      pageCount: images.length,
    };
  } finally {
    if (typeof (pdfProxy as any).destroy === 'function') {
      await (pdfProxy as any).destroy();
    }
  }
}
