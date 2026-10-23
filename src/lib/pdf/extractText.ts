import type { PDFPageProxy } from 'pdfjs-dist';

export async function extractTextFromPage(page: PDFPageProxy): Promise<string> {
  try {
    const textContent = await page.getTextContent();
    const items = textContent.items as Array<{
      str: string;
      transform?: number[];
      hasEOL?: boolean;
    }>;

    if (!items || items.length === 0) {
      return '';
    }

    // Group items by vertical position (Y coordinate)
    const lines: Array<{ y: number; text: string }> = [];
    let currentY: number | null = null;
    let currentLine = '';

    for (const item of items) {
      const itemText = item.str;
      // transform matrix: [scaleX, skewY, skewX, scaleY, transX, transY]
      const y = item.transform ? Math.round(item.transform[5]) : 0;

      if (currentY === null) {
        currentY = y;
        currentLine = itemText;
      } else if (Math.abs(y - currentY) > 4) {
        // New line detected
        if (currentLine.trim()) {
          lines.push({ y: currentY, text: currentLine.trim() });
        }
        currentY = y;
        currentLine = itemText;
      } else {
        // Same line: add space if needed
        if (currentLine.length > 0 && !currentLine.endsWith(' ') && !itemText.startsWith(' ')) {
          currentLine += ' ' + itemText;
        } else {
          currentLine += itemText;
        }
      }

      if (item.hasEOL) {
        if (currentLine.trim()) {
          lines.push({ y: currentY, text: currentLine.trim() });
        }
        currentY = null;
        currentLine = '';
      }
    }

    if (currentLine.trim() && currentY !== null) {
      lines.push({ y: currentY, text: currentLine.trim() });
    }

    // Sort lines from top of the page (higher Y) to bottom (lower Y)
    lines.sort((a, b) => b.y - a.y);

    return lines.map((l) => l.text).join('\n');
  } catch (error) {
    console.warn('Gagal mengekstrak teks halaman:', error);
    return '';
  }
}
