import { PDFDocument } from 'pdf-lib';

export async function compressPdfFile(
  srcArrayBuffer: ArrayBuffer,
  onProgress?: (msg: string) => void,
): Promise<{ bytes: Uint8Array; originalSize: number; compressedSize: number }> {
  if (onProgress) onProgress('Memuat dokumen PDF...');
  const srcDoc = await PDFDocument.load(srcArrayBuffer.slice(0), { ignoreEncryption: true });

  if (onProgress) onProgress('Mengoptimalkan struktur & metadata...');

  srcDoc.setTitle('');
  srcDoc.setAuthor('');
  srcDoc.setSubject('');
  srcDoc.setKeywords([]);
  srcDoc.setProducer('Kang PDF');
  srcDoc.setCreator('Kang PDF');

  const compressedBytes = await srcDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  return {
    bytes: compressedBytes,
    originalSize: srcArrayBuffer.byteLength,
    compressedSize: compressedBytes.byteLength,
  };
}
