import type { DetectedField, PageInfo } from '../../types';

export function detectFieldsFromPages(pages: PageInfo[]): DetectedField[] {
  const fieldOccurrences = new Map<
    string,
    {
      displayName: string;
      matchedPages: Set<number>;
      samples: Set<string>;
    }
  >();

  // Heuristik regex untuk menemukan pasangan "Label: Nilai" atau "Label | Nilai" (format tabel formulir)
  // Contoh:
  // "Nama: Budi Santoso"
  // "Nama | Samsiati, S. Pd"
  // "NIK : 320101010101"
  // "No. Faktur = INV-2026-001"
  const linePattern = /^\s*([A-Za-z0-9\.\s/_-]{2,28})\s*[:=|]\s*(.+)$/;

  for (const page of pages) {
    const combinedText = ((page.ocrText || '') + '\n' + (page.text || '')).trim();
    if (!combinedText) continue;

    const lines = combinedText.split('\n');

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const match = line.match(linePattern);
      if (match) {
        const rawKey = match[1].trim();
        const rawValue = match[2].trim().replace(/^[:=|]\s*/, '').trim();

        // Singkirkan label yang terlalu panjang atau nilai yang terlalu pendek/panjang
        if (rawKey.length >= 2 && rawKey.length <= 25 && rawValue.length >= 2 && rawValue.length <= 80) {
          // Normalisasi key
          const normalizedKey = rawKey.toLowerCase();
          
          if (!fieldOccurrences.has(normalizedKey)) {
            fieldOccurrences.set(normalizedKey, {
              displayName: formatDisplayName(rawKey),
              matchedPages: new Set<number>(),
              samples: new Set<string>(),
            });
          }

          const entry = fieldOccurrences.get(normalizedKey)!;
          entry.matchedPages.add(page.pageNumber);
          if (entry.samples.size < 4 && rawValue) {
            entry.samples.add(rawValue);
          }
        }
      }
    }
  }

  // Konversi ke array dan urutkan berdasarkan jumlah halaman yang cocok (terbanyak di atas)
  const results: DetectedField[] = [];
  for (const [key, data] of fieldOccurrences.entries()) {
    if (data.matchedPages.size > 0) {
      results.push({
        label: key,
        displayName: data.displayName,
        matchedPages: data.matchedPages.size,
        sampleValues: Array.from(data.samples),
      });
    }
  }

  // Prioritaskan label nama & identitas umum
  const priorityLabels = [
    'nama',
    'nama lengkap',
    'nama pasien',
    'nama siswa',
    'nama karyawan',
    'nama pegawai',
    'nik',
    'nip',
    'nip/nik',
    'no. faktur',
    'invoice',
    'nomor',
  ];

  results.sort((a, b) => {
    const aPriority = priorityLabels.indexOf(a.label);
    const bPriority = priorityLabels.indexOf(b.label);
    if (aPriority !== -1 && bPriority !== -1) {
      return aPriority - bPriority;
    }
    if (aPriority !== -1) return -1;
    if (bPriority !== -1) return 1;
    return b.matchedPages - a.matchedPages;
  });

  return results;
}

function formatDisplayName(key: string): string {
  return key
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Ekstraksi nilai field tertentu dari teks halaman (mendukung :, =, dan |)
 */
export function extractFieldValue(text: string, fieldLabel: string): string | null {
  if (!text || !fieldLabel) return null;

  const escaped = fieldLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Match "fieldLabel : Value" atau "fieldLabel | Value"
  const regex = new RegExp(`(?:^|\\n|\\|)\\s*${escaped}\\s*[:=|]\\s*([^\\n\\r|]+)`, 'i');
  const match = text.match(regex);
  if (match && match[1]) {
    const val = match[1].trim();
    // Hilangkan prefix tambahan jika ada
    return val.replace(/^[:=|]\s*/, '').trim();
  }

  return null;
}
