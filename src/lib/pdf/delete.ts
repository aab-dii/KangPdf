import { PDFDocument, degrees } from 'pdf-lib';

export async function removePdfPages(
  srcArrayBuffer: ArrayBuffer,
  pagesToRemove: number[],
  pageRotations: Record<number, number> = {},
): Promise<Uint8Array> {
  const removeSet = new Set(pagesToRemove);
  const srcDoc = await PDFDocument.load(srcArrayBuffer.slice(0), { ignoreEncryption: true });
  const total = srcDoc.getPageCount();
  const keepIndices: number[] = [];

  for (let i = 0; i < total; i++) {
    if (!removeSet.has(i + 1)) keepIndices.push(i);
  }

  if (keepIndices.length === 0) {
    throw new Error('Tidak bisa menghapus semua halaman. Sisakan minimal 1 halaman.');
  }

  const outDoc = await PDFDocument.create();
  const copiedPages = await outDoc.copyPages(srcDoc, keepIndices);
  copiedPages.forEach((page, idx) => {
    const pageNumber = keepIndices[idx] + 1;
    const extraRotation = pageRotations[pageNumber] || 0;
    if (extraRotation !== 0) {
      const nextRotation = (page.getRotation().angle + extraRotation) % 360;
      page.setRotation(degrees(nextRotation));
    }
    outDoc.addPage(page);
  });

  return outDoc.save();
}
