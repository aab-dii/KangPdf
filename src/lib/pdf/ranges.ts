import type { PageGroup } from '../../types';

export interface ParseGroupsResult {
  groups: PageGroup[];
  error?: string;
  uncoveredPages: number[];
  coveredPages: number[];
}

/**
 * Parsing input rentang dan halaman kustom.
 * Mendukung pemisahan grup menggunakan titik koma (;), pipa (|), baris baru (\n),
 * maupun rentang koma klasik (1-3, 4-6).
 *
 * Contoh valid:
 * - "1, 2, 5 ; 3, 4, 6" -> File 1: [1, 2, 5], File 2: [3, 4, 6]
 * - "1, 2, 5"           -> File 1: [1, 2, 5] (sisa 3, 4, 6 dapat dijadikan File 2 dengan 1 klik)
 * - "1-3, 4-6"          -> File 1: [1, 2, 3], File 2: [4, 5, 6]
 * - "1-2, 5 ; 3, 4, 6"  -> File 1: [1, 2, 5], File 2: [3, 4, 6]
 */
export function parsePageRanges(
  input: string,
  totalPages: number,
  excludedPages: number[] = []
): ParseGroupsResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      groups: [],
      error: 'Tentukan halaman atau rentang (contoh: 1, 2, 5 ; 3, 4, 6).',
      uncoveredPages: [],
      coveredPages: [],
    };
  }

  const excludedSet = new Set(excludedPages);

  // Tentukan apakah input menggunakan pembatas grup eksplisit (; atau | atau baris baru)
  let rawGroupChunks: string[] = [];
  if (/[;|\n]/.test(trimmed)) {
    rawGroupChunks = trimmed
      .split(/[;|\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  } else {
    // Jika tidak ada ;, cek apakah berupa rentang koma klasik (misal "1-3, 4-6")
    // atau kumpulan angka tidak beraturan (misal "1, 2, 5")
    const commaParts = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    const hasRanges = commaParts.some((p) => p.includes('-'));

    if (hasRanges) {
      // Format rentang klasik: tiap bagian koma adalah 1 grup (1-3) dan (4-6)
      rawGroupChunks = commaParts;
    } else {
      // Format daftar halaman bebas untuk 1 file: "1, 2, 5" dijadikan 1 grup!
      rawGroupChunks = [trimmed];
    }
  }

  const groups: PageGroup[] = [];
  const allCoveredSet = new Set<number>();

  for (let gIdx = 0; gIdx < rawGroupChunks.length; gIdx++) {
    const chunk = rawGroupChunks[gIdx];
    const subParts = chunk.split(',').map((s) => s.trim()).filter(Boolean);

    if (subParts.length === 0) continue;

    const groupPagesSet = new Set<number>();

    for (const part of subParts) {
      // Format part bisa "5" atau "1-3"
      const match = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
      if (!match) {
        return {
          groups: [],
          error: `Format bagian "${part}" tidak dikenali. Gunakan angka atau rentang (contoh: 1, 2, 5 atau 1-3).`,
          uncoveredPages: [],
          coveredPages: [],
        };
      }

      const start = parseInt(match[1], 10);
      const end = match[2] ? parseInt(match[2], 10) : start;

      if (start < 1) {
        return {
          groups: [],
          error: `Nomor halaman tidak boleh kurang dari 1 pada "${part}".`,
          uncoveredPages: [],
          coveredPages: [],
        };
      }

      if (start > totalPages) {
        return {
          groups: [],
          error: `Halaman ${start} melebihi total halaman dokumen (${totalPages}).`,
          uncoveredPages: [],
          coveredPages: [],
        };
      }

      if (end > totalPages) {
        return {
          groups: [],
          error: `Halaman ${end} melebihi total halaman dokumen (${totalPages}).`,
          uncoveredPages: [],
          coveredPages: [],
        };
      }

      if (start > end) {
        return {
          groups: [],
          error: `Rentang terbalik pada "${part}": halaman awal (${start}) lebih besar dari ${end}.`,
          uncoveredPages: [],
          coveredPages: [],
        };
      }

      for (let p = start; p <= end; p++) {
        if (excludedSet.has(p)) continue;
        groupPagesSet.add(p);
        allCoveredSet.add(p);
      }
    }

    const sortedPages = Array.from(groupPagesSet).sort((a, b) => a - b);
    if (sortedPages.length === 0) continue;

    const displayLabel = formatPagesDisplay(sortedPages);
    groups.push({
      id: `group_${gIdx + 1}_${sortedPages.join('_')}`,
      pages: sortedPages,
      displayLabel,
      index: gIdx + 1,
      start: sortedPages[0],
      end: sortedPages[sortedPages.length - 1],
    });
  }

  // Hitung halaman yang belum masuk ke file manapun
  const uncoveredPages: number[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (!allCoveredSet.has(p) && !excludedSet.has(p)) {
      uncoveredPages.push(p);
    }
  }

  return {
    groups,
    uncoveredPages,
    coveredPages: Array.from(allCoveredSet).sort((a, b) => a - b),
  };
}

export function formatPagesDisplay(pages: number[]): string {
  if (pages.length === 0) return '';
  if (pages.length === 1) return `Hal ${pages[0]}`;

  // Kompres urutan jika berurutan (misal 1, 2, 3 -> 1-3, 5)
  const ranges: string[] = [];
  let rStart = pages[0];
  let rEnd = pages[0];

  for (let i = 1; i < pages.length; i++) {
    if (pages[i] === rEnd + 1) {
      rEnd = pages[i];
    } else {
      ranges.push(rStart === rEnd ? `${rStart}` : `${rStart}-${rEnd}`);
      rStart = pages[i];
      rEnd = pages[i];
    }
  }
  ranges.push(rStart === rEnd ? `${rStart}` : `${rStart}-${rEnd}`);

  return `Hal ${ranges.join(', ')}`;
}

export function generateEvenRanges(
  totalPages: number,
  pagesPerFile: number,
  excludedPages: number[] = []
): PageGroup[] {
  if (pagesPerFile <= 0) pagesPerFile = 1;
  const excludedSet = new Set(excludedPages);
  const groups: PageGroup[] = [];
  let currentStart = 1;
  let index = 1;

  while (currentStart <= totalPages) {
    const currentEnd = Math.min(currentStart + pagesPerFile - 1, totalPages);
    const pages: number[] = [];
    for (let p = currentStart; p <= currentEnd; p++) {
      if (!excludedSet.has(p)) pages.push(p);
    }

    if (pages.length > 0) {
      groups.push({
        id: `group_${index}_${currentStart}_${currentEnd}`,
        pages,
        displayLabel: formatPagesDisplay(pages),
        index,
        start: pages[0],
        end: pages[pages.length - 1],
      });
      index++;
    }

    currentStart = currentEnd + 1;
  }

  return groups;
}

export function groupsToString(groups: PageGroup[]): string {
  return groups
    .map((g) => {
      // Jika halaman berurutan penuh, tulis misal 1-3
      return formatPagesDisplay(g.pages).replace(/^Hal\s+/, '');
    })
    .join(' ; ');
}
