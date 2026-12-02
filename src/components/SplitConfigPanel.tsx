import React from 'react';
import { Layers, SplitSquareVertical, AlertCircle, Info, Calculator, PlusCircle, Check } from 'lucide-react';
import type { PageGroup, SplitModeType } from '../types';
import { generateEvenRanges, groupsToString } from '../lib/pdf/ranges';

interface SplitConfigPanelProps {
  totalPages: number;
  mode: SplitModeType;
  onModeChange: (mode: SplitModeType) => void;
  rangesInput: string;
  onRangesInputChange: (val: string) => void;
  parsedRanges: PageGroup[];
  rangesError?: string;
  uncoveredPages: number[];
  removedPages: number[];
}

export const SplitConfigPanel: React.FC<SplitConfigPanelProps> = ({
  totalPages,
  mode,
  onModeChange,
  rangesInput,
  onRangesInputChange,
  parsedRanges,
  rangesError,
  uncoveredPages,
  removedPages,
}) => {
  const handlePresetEven = (pagesPerFile: number) => {
    onRangesInputChange(groupsToString(generateEvenRanges(totalPages, pagesPerFile, removedPages)));
  };

  const handlePresetOddEven = () => {
    const odds: number[] = [];
    const evens: number[] = [];
    for (let i = 1; i <= totalPages; i++) (i % 2 ? odds : evens).push(i);
    onRangesInputChange([odds.join(', '), evens.join(', ')].filter(Boolean).join(' ; '));
  };

  const handleAddRemainingAsNewGroup = () => {
    if (uncoveredPages.length === 0) return;
    const remainingStr = uncoveredPages.join(', ');
    const current = rangesInput.trim();
    onRangesInputChange(current ? `${current} ; ${remainingStr}` : remainingStr);
  };

  const activePageCount = totalPages - removedPages.length;

  return (
    <div className="panel-card">
      <div className="section-title">
        <div className="section-number">2</div>
        <span>Mode Pemisahan &amp; Pengelompokan Halaman</span>
      </div>

      {removedPages.length > 0 && (
        <div className="alert-box alert-warning" style={{ marginTop: 0, marginBottom: 14 }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <div><strong>{removedPages.length} halaman</strong> ditandai dihapus dan tidak akan ikut pada hasil pemisahan.</div>
        </div>
      )}

      <div className="tab-container">
        <button type="button" className={`tab-btn ${mode === 'per_page' ? 'active' : ''}`} onClick={() => onModeChange('per_page')}>
          <Layers size={16} />
          <span>Per Halaman ({activePageCount} File)</span>
        </button>
        <button type="button" className={`tab-btn ${mode === 'ranges' ? 'active' : ''}`} onClick={() => onModeChange('ranges')}>
          <SplitSquareVertical size={16} />
          <span>Pilih Halaman Bebas / Acak</span>
        </button>
      </div>

      {mode === 'per_page' ? (
        <p style={{ fontSize: '0.875rem', color: '#3f3f46' }}>
          Setiap halaman akan dipisahkan menjadi 1 file PDF tersendiri (total <strong>{activePageCount} file</strong>).
        </p>
      ) : (
        <div>
          <label className="input-label" htmlFor="range-input">
            Tentukan Halaman per File (Pisahkan antar file dengan titik koma <code>;</code>):
          </label>
          <input
            id="range-input"
            type="text"
            className="text-input text-input-mono"
            placeholder="Contoh: 1, 2, 5 ; 3, 4, 6"
            value={rangesInput}
            onChange={(e) => onRangesInputChange(e.target.value)}
          />
          <div style={{ fontSize: '0.75rem', color: '#52525b', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
            💡 Tips: Ketik <code>1, 2, 5 ; 3, 4, 6</code> untuk buat File 1 berisi hal 1,2,5 &amp; File 2 hal 3,4,6.
          </div>

          {rangesError ? (
            <div className="alert-box alert-error" style={{ marginTop: 10 }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <div>{rangesError}</div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: '0.85rem', fontWeight: 700 }}>
              <Info size={15} />
              <span>Akan menghasilkan <strong>{parsedRanges.length} file PDF</strong></span>
            </div>
          )}

          {!rangesError && parsedRanges.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {parsedRanges.map((g, idx) => (
                <div key={g.id} style={{ background: 'color-mix(in srgb, var(--periwinkle) 30%, #fff)', border: '1.5px solid var(--ink)', padding: '4px 10px', borderRadius: 8, fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                  <strong>File {idx + 1}:</strong> Hal {g.pages.join(', ')}
                </div>
              ))}
            </div>
          )}

          {uncoveredPages.length > 0 && !rangesError && (
            <div className="alert-box alert-warning" style={{ marginTop: 12, flexDirection: 'column', alignItems: 'stretch' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <div>Halaman belum terpilih: <strong>Hal {uncoveredPages.join(', ')}</strong></div>
              </div>
              <button type="button" className="brutal-btn btn-sm" style={{ marginTop: 8, alignSelf: 'flex-start', background: 'var(--mint)' }} onClick={handleAddRemainingAsNewGroup}>
                <PlusCircle size={14} />
                <span>Jadikan Sisa Halaman Sebagai File ke-{parsedRanges.length + 1}</span>
              </button>
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', fontWeight: 700, display: 'block', marginBottom: 6 }}>Preset Cepat:</span>
            <div className="chips-group" style={{ marginTop: 0 }}>
              <button type="button" className="chip" onClick={() => onRangesInputChange('1, 2, 5 ; 3, 4, 6')}>
                <Check size={12} /><span>Contoh (1, 2, 5 &amp; Sisanya)</span>
              </button>
              <button type="button" className="chip" onClick={() => handlePresetEven(2)}>
                <Calculator size={13} /><span>Bagi Tiap 2 Hal</span>
              </button>
              <button type="button" className="chip" onClick={handlePresetOddEven}>
                <Calculator size={13} /><span>Ganjil / Genap</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
