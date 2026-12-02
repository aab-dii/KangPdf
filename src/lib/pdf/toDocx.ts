import { Document, Packer, Paragraph, TextRun, AlignmentType } from 'docx';

export interface DocxPage {
  pageNumber: number;
  text: string;
  ocrText?: string;
}

export async function convertPagesToDocx(
  pages: DocxPage[],
  fileName: string,
  onProgress?: (msg: string) => void,
): Promise<Blob> {
  const paragraphs: Paragraph[] = [];

  const title = new Paragraph({
    children: [
      new TextRun({
        text: fileName.replace(/\.pdf$/i, ''),
        bold: true,
        size: 32,
      }),
    ],
    alignment: AlignmentType.CENTER,
    spacing: { after: 300 },
  });
  paragraphs.push(title);

  pages.forEach((page, index) => {
    if (onProgress) onProgress(`Menyusun halaman ${index + 1}/${pages.length}...`);

    const textContent = (page.ocrText || page.text || '').trim();
    const lines = textContent ? textContent.split('\n').filter((l) => l.trim()) : [];

    if (index > 0) {
      paragraphs.push(new Paragraph({ text: '', pageBreakBefore: true }));
    }

    if (lines.length === 0) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `(Halaman ${page.pageNumber} tidak memiliki teks yang dapat diekstrak)`,
              italics: true,
              color: '999999',
            }),
          ],
        }),
      );
    } else {
      lines.forEach((line) => {
        paragraphs.push(
          new Paragraph({
            children: [new TextRun({ text: line, size: 24 })],
            spacing: { after: 120 },
          }),
        );
      });
    }
  });

  const doc = new Document({
    creator: 'Kang PDF',
    title: fileName.replace(/\.pdf$/i, ''),
    sections: [{ properties: {}, children: paragraphs }],
  });

  if (onProgress) onProgress('Membuat file DOCX...');
  return await Packer.toBlob(doc);
}
