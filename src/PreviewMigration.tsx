import { useState } from 'react';
import { exportLocalPreview, hasLocalPreview, importLocalPreview, errorMessage } from './data';
import { Notice } from './ui';
import { demoMode } from './runtime';
export default function PreviewMigration({ onImported }: { onImported: () => void }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  if (!hasLocalPreview()) return null;
  function download() { const url = URL.createObjectURL(new Blob([JSON.stringify(exportLocalPreview(), null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'portfolio-preview-backup.json'; a.click(); URL.revokeObjectURL(url); }
  async function migrate() { setBusy(true); setError(''); try { await importLocalPreview(); onImported(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } }
  return <div className="editor-panel"><h2>Konten preview sebelumnya</h2><p className="muted text-sm mb-5">Perubahan dari preview lama masih tersedia di browser ini. Unduh cadangannya, atau gabungkan ke server. Konten dengan ID yang sama akan diperbarui sesuai preview.</p><div className="flex flex-wrap gap-3"><button className="button" onClick={download}>Unduh backup preview</button>{!demoMode && <button className="button" disabled={busy} onClick={() => void migrate()}>{busy ? 'Memindahkan…' : 'Pindahkan preview ke server'}</button>}</div>{error && <Notice error>{error}</Notice>}</div>;
}
