export interface SourceDocument {
  id: string;
  fileName: string;
  sizeBytes: number;
  pageCount: number;
  arrayBuffer: ArrayBuffer;
}

export interface PageInfo {
  pageNumber: number; // 1-indexed
  thumbnailUrl: string;
  text: string;
  hasText: boolean;
  width: number;
  height: number;
  ocrText?: string;
  isOcrRunning?: boolean;
  isOcrDone?: boolean;
}

export type SplitModeType = 'per_page' | 'ranges';

export interface PageGroup {
  id: string;
  pages: number[]; // e.g. [1, 2, 5]
  displayLabel: string; // e.g. "Hal 1, 2, 5" or "Hal 1-3"
  index: number; // 1-indexed file sequence
  // Compatibility helpers
  start: number;
  end: number;
}

export type PageRange = PageGroup;

export interface DetectedField {
  label: string;
  displayName: string;
  matchedPages: number;
  sampleValues: string[];
}

export interface NamingConfig {
  selectedField: string;
  template: string;
  fallbackPattern: string;
  separator: string;
  maxLength: number;
}

export interface OutputFileItem {
  id: string;
  range: PageGroup;
  extractedValues: Record<string, string>;
  suggestedName: string;
  finalName: string;
  status: 'ok' | 'warning' | 'error';
  warningMessage?: string;
  pdfBlob?: Blob;
  sizeBytes?: number;
}

export type ProcessingStatus = 
  | 'idle' 
  | 'loading' 
  | 'rendering_pages' 
  | 'ocr_processing'
  | 'ready' 
  | 'splitting' 
  | 'completed' 
  | 'error';
