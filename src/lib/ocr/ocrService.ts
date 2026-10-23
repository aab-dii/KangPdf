import { createWorker } from 'tesseract.js';

let sharedWorkerPromise: Promise<any> | null = null;

async function getSharedWorker(onProgress?: (progress: number) => void) {
  if (!sharedWorkerPromise) {
    sharedWorkerPromise = (async () => {
      try {
        const worker = await createWorker(['ind', 'eng'], 1, {
          logger: (m) => {
            if (m.status === 'recognizing text' && onProgress) {
              onProgress(Math.round(m.progress * 100));
            }
          },
        });
        return worker;
      } catch (err) {
        console.warn('Gagal memuat ind+eng, mencoba eng default:', err);
        const fallbackWorker = await createWorker('eng', 1, {
          logger: (m) => {
            if (m.status === 'recognizing text' && onProgress) {
              onProgress(Math.round(m.progress * 100));
            }
          },
        });
        return fallbackWorker;
      }
    })();
  }
  return sharedWorkerPromise;
}

export async function performOcrOnCanvas(
  canvas: HTMLCanvasElement,
  onProgress?: (progress: number) => void
): Promise<string> {
  const worker = await getSharedWorker(onProgress);
  const result = await worker.recognize(canvas);
  return result?.data?.text || '';
}

export async function terminateOcrWorker(): Promise<void> {
  if (sharedWorkerPromise) {
    try {
      const worker = await sharedWorkerPromise;
      await worker.terminate();
    } catch (e) {
      console.warn('Error terminating OCR worker:', e);
    }
    sharedWorkerPromise = null;
  }
}
