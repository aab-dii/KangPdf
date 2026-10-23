import type { PDFPageProxy } from 'pdfjs-dist';

export async function renderPageThumbnail(
  page: PDFPageProxy,
  maxWidth = 260
): Promise<{ url: string; width: number; height: number }> {
  const viewportInitial = page.getViewport({ scale: 1 });
  const scale = maxWidth / viewportInitial.width;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  const context = canvas.getContext('2d', { alpha: false });
  if (!context) {
    throw new Error('Canvas 2D context tidak tersedia');
  }

  // Set crisp white background
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);

  // Render to canvas
  const renderTask = page.render({
    canvasContext: context,
    viewport,
    canvas,
  });

  await renderTask.promise;

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          resolve({
            url,
            width: viewport.width,
            height: viewport.height,
          });
        } else {
          // Fallback to data URL
          resolve({
            url: canvas.toDataURL('image/jpeg', 0.8),
            width: viewport.width,
            height: viewport.height,
          });
        }
      },
      'image/jpeg',
      0.85
    );
  });
}

export async function renderPageForOcr(
  page: PDFPageProxy,
  targetWidth = 1400
): Promise<HTMLCanvasElement> {
  const viewportInitial = page.getViewport({ scale: 1 });
  const scale = Math.max(1.5, targetWidth / viewportInitial.width);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  const context = canvas.getContext('2d', { alpha: false });
  if (!context) {
    throw new Error('Canvas 2D context tidak tersedia untuk OCR');
  }

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);

  const renderTask = page.render({
    canvasContext: context,
    viewport,
    canvas,
  });

  await renderTask.promise;
  return canvas;
}

