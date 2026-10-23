import type { NamingConfig, OutputFileItem, PageInfo, PageGroup } from '../../types';
import { extractFieldValue } from './detectFields';
import { sanitizeFileName } from './sanitize';

export function generateOutputFileItems(
  ranges: PageGroup[],
  pages: PageInfo[],
  config: NamingConfig,
  customNamesOverride?: Record<string, string>
): OutputFileItem[] {
  const pageMap = new Map<number, PageInfo>();
  pages.forEach((p) => pageMap.set(p.pageNumber, p));

  const items: OutputFileItem[] = [];
  const nameCounts = new Map<string, number>();

  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i];

    // Gabungkan teks dari semua halaman dalam grup ini (utamakan halaman awal)
    // Jika ada OCR teks, prioritaskan atau kombinasikan teks
    let combinedPageText = '';
    for (const pNum of range.pages) {
      const pInfo = pageMap.get(pNum);
      if (pInfo) {
        const textToUse = (pInfo.ocrText || '') + '\n' + (pInfo.text || '');
        if (textToUse.trim()) {
          combinedPageText += '\n' + textToUse.trim();
        }
      }
    }

    // Ekstrak semua token dalam template misal {Nama}, {NIK}, {halaman}, {rentang}, {index}
    const templateMatches = config.template.match(/\{([^{}]+)\}/g) || [];
    const extractedValues: Record<string, string> = {};
    let hasMissingField = false;

    // Default template variables
    const labelClean = range.displayLabel.replace(/^Hal\s+/, '');
    extractedValues['halaman'] = `${range.start}`;
    extractedValues['rentang'] = labelClean;
    extractedValues['index'] = `${range.index}`;

    for (const match of templateMatches) {
      const fieldKey = match.slice(1, -1).trim();
      const lowerKey = fieldKey.toLowerCase();

      if (['halaman', 'rentang', 'index'].includes(lowerKey)) {
        continue;
      }

      const val = extractFieldValue(combinedPageText, fieldKey);
      if (val) {
        extractedValues[fieldKey] = val;
      } else {
        hasMissingField = true;
      }
    }

    // Jika template kosong atau tidak ada token, gunakan selectedField atau default
    let rawProposedName = '';
    if (templateMatches.length > 0) {
      rawProposedName = config.template.replace(/\{([^{}]+)\}/g, (_, fieldName) => {
        const trimmed = fieldName.trim();
        const lower = trimmed.toLowerCase();
        if (extractedValues[trimmed]) return extractedValues[trimmed];
        if (extractedValues[lower]) return extractedValues[lower];
        return '';
      }).trim();
    } else if (config.selectedField) {
      const val = extractFieldValue(combinedPageText, config.selectedField);
      if (val) {
        rawProposedName = val;
      }
    }

    let status: 'ok' | 'warning' | 'error' = 'ok';
    let warningMessage = '';

    // Fallback jika nama kosong atau label tidak ditemukan
    if (!rawProposedName || hasMissingField) {
      status = 'warning';
      if (!rawProposedName) {
        rawProposedName = `Tanpa-nama-${labelClean.replace(/[\s,]+/g, '_')}`;
        warningMessage = 'Label tidak ditemukan pada halaman-halaman file ini.';
      } else {
        warningMessage = 'Sebagian token tidak ditemukan pada file ini.';
      }
    }

    // Sanitasi karakter
    const sanitizedBase = sanitizeFileName(rawProposedName, config.maxLength);

    // Cek duplikasi nama
    const lowerSanitized = sanitizedBase.toLowerCase();
    const currentCount = (nameCounts.get(lowerSanitized) || 0) + 1;
    nameCounts.set(lowerSanitized, currentCount);

    let finalCandidate = sanitizedBase;
    if (currentCount > 1) {
      finalCandidate = `${sanitizedBase} (${currentCount})`;
      if (status === 'ok') {
        status = 'warning';
        warningMessage = `Nama duplikat, ditambahkan akhiran (${currentCount}).`;
      }
    }

    // Cek apakah ada override manual dari user
    const finalName = customNamesOverride?.[range.id] !== undefined
      ? sanitizeFileName(customNamesOverride[range.id], config.maxLength)
      : finalCandidate;

    items.push({
      id: range.id,
      range,
      extractedValues,
      suggestedName: finalCandidate,
      finalName,
      status,
      warningMessage,
    });
  }

  return items;
}
