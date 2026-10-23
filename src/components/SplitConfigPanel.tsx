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
}) => {
  const handlePresetEven = (pagesPerFile: number) => {
    const generated = generateEvenRanges(totalPages, pagesPerFile);
    onRangesInputChange(groupsToString(generated));
  };

  const handlePresetOddEven = () => {
    const odds: number[] = [];
    const evens: number[] = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i % 2 !== 0) odds.push(i);
      else evens.push(i);
    }
    const parts = [odds.join(', '), evens.join(', ')].filter(Boolean);
    onRangesInputChange(parts.join(' ; '));
  };

  const handleAddRemainingAsNewGroup = () => {
    if (uncoveredPages.length === 0) return;
    const remainingStr = uncoveredPages.join(', ');
    const current = rangesInput.trim();
    if (!current) {
      onRangesInputChange(remainingStr);
    } else {
      onRangesInputChange(`${current} ; ${remainingStr}`);
    }
  };

  return (
    <div className="glass-card">
      <div className="section-title">
        <div className="section-number">2</div>
        <span>Mode Pemisahan & Pengelompokan Halaman</span>
      </div>

      <div className="tab-container">
        <button
          type="button"
          className={`tab-btn ${mode === 'per_page' ? 'active' : ''}`}
          onClick={() => onModeChange('per_page')}
        >
          <Layers size={16} />
          <span>Per Halaman ({totalPages} File)</span>
        </button>

        <button
          type="button"
          className={`tab-btn ${mode === 'ranges' ? 'active' : ''}`}
          onClick={() => onModeChange('ranges')}
        >
          <SplitSquareVertical size={16} />
          <span>Pilih Halaman Bebas / Acak</span>
        </button>
      </div>

      {mode === 'per_page' ? (
        <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          <p>
            Setiap halaman akan dipisahkan menjadi 1 file PDF tersendiri (total{' '}
            <strong style={{ color: 'var(--text-main)' }}>{totalPages} file</strong>).
          </p>
        </div>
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

          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 6 }}>
            💡 <em>Tips:</em> Ketik <code>1, 2, 5 ; 3, 4, 6</code> untuk membuat File 1 berisi hal 1, 2, 5 dan File 2 berisi hal 3, 4, 6.
          </div>

          {rangesError ? (
            <div className="alert-box alert-error" style={{ marginTop: 10 }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <div>{rangesError}</div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: '0.85rem', color: 'var(--accent-emerald)' }}>
              <Info size={15} />
              <span>
                Akan menghasilkan <strong>{parsedRanges.length} file PDF</strong>
              </span>
            </div>
          )}

          {/* Group summary badges */}
          {!rangesError && parsedRanges.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {parsedRanges.map((g, idx) => (
                <div
                  key={g.id}
                  style={{
                    background: 'rgba(99, 102, 241, 0.12)',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.78rem',
                  }}
                >
                  <strong style={{ color: '#c7d2fe' }}>File {idx + 1}:</strong>{' '}
                  <span>Hal {g.pages.join(', ')}</span>
                </div>
              ))}
            </div>
          )}

          {/* Uncovered Pages Notice with 1-click Add Button */}
          {uncoveredPages.length > 0 && !rangesError && (
            <div className="alert-box alert-warning" style={{ marginTop: 12, flexDirection: 'column', alignItems: 'stretch' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <div>
                  Halaman belum terpilih: <strong>Hal {uncoveredPages.join(', ')}</strong>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-outline-emerald btn-sm"
                style={{ marginTop: 8, alignSelf: 'flex-start' }}
                onClick={handleAddRemainingAsNewGroup}
              >
                <PlusCircle size={14} />
                <span>Jadikan Sisa Halaman (Hal {uncoveredPages.join(', ')}) Sebagai File ke-{parsedRanges.length + 1}</span>
              </button>
            </div>
          )}

          {/* Presets */}
          <div style={{ marginTop: 16 }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
              Preset Cepat:
            </span>
            <div className="chips-group" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="chip"
                onClick={() => onRangesInputChange(`1, 2, 5 ; 3, 4, 6`)}
                title="Contoh pengelompokan halaman tidak beraturan"
              >
                <Check size={12} />
                <span>Contoh (1, 2, 5 & Sisanya)</span>
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => handlePresetEven(2)}
              >
                <Calculator size={13} />
                <span>Bagi Tiap 2 Hal</span>
              </button>
              <button
                type="button"
                className="chip"
                onClick={handlePresetOddEven}
              >
                <Calculator size={13} />
                <span>Ganjil / Genap</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
