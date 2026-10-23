import React, { useState } from 'react';
import { Sparkles, AlertTriangle, CheckCircle, Edit3, Check } from 'lucide-react';
import type { DetectedField, NamingConfig, OutputFileItem } from '../types';

interface NamingPanelProps {
  fields: DetectedField[];
  config: NamingConfig;
  onConfigChange: (newConfig: NamingConfig) => void;
  outputItems: OutputFileItem[];
  customNamesOverride: Record<string, string>;
  onCustomNameChange: (rangeId: string, newName: string) => void;
}

export const NamingPanel: React.FC<NamingPanelProps> = ({
  fields,
  config,
  onConfigChange,
  outputItems,
  customNamesOverride,
  onCustomNameChange,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempEditValue, setTempEditValue] = useState('');

  const handleSelectField = (field: DetectedField) => {
    onConfigChange({
      ...config,
      selectedField: field.label,
      template: `{${field.displayName}}`,
    });
  };

  const handleAddToken = (token: string) => {
    const current = config.template.trim();
    const newTemplate = current ? `${current}_${token}` : token;
    onConfigChange({
      ...config,
      template: newTemplate,
    });
  };

  const startEdit = (item: OutputFileItem) => {
    setEditingId(item.id);
    setTempEditValue(item.finalName);
  };

  const saveEdit = (rangeId: string) => {
    onCustomNameChange(rangeId, tempEditValue);
    setEditingId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, rangeId: string) => {
    if (e.key === 'Enter') {
      saveEdit(rangeId);
    } else if (e.key === 'Escape') {
      setEditingId(null);
    }
  };

  const warningCount = outputItems.filter((item) => item.status === 'warning').length;

  return (
    <div className="glass-card">
      <div className="section-title">
        <div className="section-number">3</div>
        <span>Penamaan Cerdas File</span>
      </div>

      {/* Detected Fields from OCR / Text scan */}
      <div style={{ marginBottom: 18 }}>
        <label className="input-label">Label Terdeteksi dari Isi Dokumen:</label>
        {fields.length > 0 ? (
          <div className="chips-group">
            {fields.map((field) => {
              const isActive =
                config.template.toLowerCase().includes(`{${field.displayName.toLowerCase()}}`) ||
                config.selectedField.toLowerCase() === field.label.toLowerCase();

              return (
                <button
                  key={field.label}
                  type="button"
                  className={`chip ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelectField(field)}
                >
                  <Sparkles size={13} />
                  <span>{field.displayName}</span>
                  <span className="chip-tag">{field.matchedPages} hal</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Tidak ada label teks otomatis yang terdeteksi. Anda tetap dapat menggunakan template seperti{' '}
            <code>dokumen_{'{halaman}'}</code>.
          </p>
        )}
      </div>

      {/* Template input */}
      <div style={{ marginBottom: 18 }}>
        <label className="input-label" htmlFor="template-input">
          Template Penamaan File:
        </label>
        <input
          id="template-input"
          type="text"
          className="text-input text-input-mono"
          placeholder="Contoh: {Nama}_{NIK} atau {Nama}_{halaman}"
          value={config.template}
          onChange={(e) =>
            onConfigChange({
              ...config,
              template: e.target.value,
            })
          }
        />

        {/* Quick Token Appenders */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Tambah token:</span>
          {fields.slice(0, 3).map((f) => (
            <button
              key={f.label}
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '3px 8px', fontSize: '0.75rem' }}
              onClick={() => handleAddToken(`{${f.displayName}}`)}
            >
              + {'{' + f.displayName + '}'}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ padding: '3px 8px', fontSize: '0.75rem' }}
            onClick={() => handleAddToken('{halaman}')}
          >
            + {'{halaman}'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ padding: '3px 8px', fontSize: '0.75rem' }}
            onClick={() => handleAddToken('{rentang}')}
          >
            + {'{rentang}'}
          </button>
        </div>
      </div>

      {/* Status summary */}
      {warningCount > 0 && (
        <div className="alert-box alert-warning" style={{ marginBottom: 16 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div>
            Terdapat <strong>{warningCount} file</strong> dengan penamaan fallback/duplikat. Anda dapat
            mengubah nama secara manual langsung pada tabel di bawah.
          </div>
        </div>
      )}

      {/* Preview Table */}
      <div style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <label className="input-label" style={{ margin: 0 }}>
            Pratinjau Hasil Penamaan ({outputItems.length} File):
          </label>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Klik ikon pensil untuk mengubah nama per file
          </span>
        </div>

        <div className="preview-table-container">
          <table className="preview-table">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>No</th>
                <th style={{ width: '90px' }}>Halaman</th>
                <th>Nama File Hasil</th>
                <th style={{ width: '130px' }}>Status</th>
                <th style={{ width: '70px', textAlign: 'center' }}>Edit</th>
              </tr>
            </thead>
            <tbody>
              {outputItems.map((item, index) => {
                const isEditing = editingId === item.id;
                const isOverridden = customNamesOverride[item.id] !== undefined;

                return (
                  <tr key={item.id} className={item.status === 'warning' ? 'has-warning' : ''}>
                    <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{index + 1}</td>
                    <td>
                      <span
                        style={{
                          background: 'rgba(255, 255, 255, 0.06)',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {item.range.start === item.range.end
                          ? `Hal ${item.range.start}`
                          : `Hal ${item.range.start}-${item.range.end}`}
                      </span>
                    </td>
                    <td>
                      {isEditing ? (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <input
                            type="text"
                            autoFocus
                            className="text-input text-input-mono"
                            style={{ padding: '4px 8px', fontSize: '0.85rem' }}
                            value={tempEditValue}
                            onChange={(e) => setTempEditValue(e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, item.id)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ padding: '4px 8px' }}
                            onClick={() => saveEdit(item.id)}
                          >
                            <Check size={14} />
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.85rem',
                              color: isOverridden ? '#a5b4fc' : 'var(--text-main)',
                              fontWeight: 500,
                            }}
                          >
                            {item.finalName}.pdf
                          </span>
                          {isOverridden && (
                            <span
                              style={{
                                fontSize: '0.68rem',
                                background: 'rgba(99, 102, 241, 0.2)',
                                color: '#c7d2fe',
                                padding: '1px 5px',
                                borderRadius: '3px',
                              }}
                            >
                              manual
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td>
                      {item.status === 'ok' ? (
                        <span className="status-badge status-ok">
                          <CheckCircle size={12} />
                          <span>Siap</span>
                        </span>
                      ) : (
                        <span
                          className="status-badge status-warning"
                          title={item.warningMessage || 'Perlu diperiksa'}
                        >
                          <AlertTriangle size={12} />
                          <span>Cek Nama</span>
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          padding: 4,
                          borderRadius: '4px',
                        }}
                        title="Edit nama file ini"
                        onClick={() => startEdit(item)}
                      >
                        <Edit3 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
