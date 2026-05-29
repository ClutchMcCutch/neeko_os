import { CheckCircle2, Download, HardDrive, RotateCcw, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AppData } from '../types';
import { parseWorkspaceBackup, serializeWorkspaceBackup } from '../utils/storage';

interface WorkspaceDataControlsProps {
  data: AppData;
  lastSavedAt: string;
  onImport: (data: AppData) => void;
  onReset: () => void;
}

export default function WorkspaceDataControls({
  data,
  lastSavedAt,
  onImport,
  onReset,
}: WorkspaceDataControlsProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState('');
  const lastSavedLabel = lastSavedAt
    ? new Date(lastSavedAt).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Not saved yet';

  const exportWorkspace = () => {
    const blob = new Blob([serializeWorkspaceBackup(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `neeko-eventos-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMessage('Workspace exported');
  };

  const importWorkspace = async (file: File | undefined) => {
    if (!file) return;

    try {
      const imported = parseWorkspaceBackup(await file.text());
      onImport(imported);
      setMessage('Workspace imported');
    } catch {
      setMessage('Import failed. Use a Neeko EventOS JSON backup.');
    } finally {
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <section className="mt-5 overflow-hidden rounded-lg border border-white/10 bg-white/[0.045] p-3 text-sm text-stone-400 shadow-premium lg:mt-6">
      <div className="accent-rule -mx-3 -mt-3 mb-3" />
      <div className="flex items-start gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-neeko-mint/25 bg-neeko-mint/10 text-neeko-mint">
          <HardDrive size={16} />
        </span>
        <div>
          <p className="font-semibold text-stone-200">Workspace Memory</p>
          <p className="mt-1 leading-5">Autosaves here. Export a backup to share with your partner.</p>
        </div>
      </div>

      <div className="mt-3 rounded-md border border-white/10 bg-ink-950/45 p-2">
        <div className="flex items-center gap-2 text-xs text-neeko-mint">
          <CheckCircle2 size={14} />
          Saved locally
        </div>
        <p className="mt-1 text-xs text-stone-500">{lastSavedLabel}</p>
      </div>

      <input
        ref={inputRef}
        className="hidden"
        type="file"
        accept="application/json,.json"
        onChange={(event) => void importWorkspace(event.target.files?.[0])}
      />
      <div className="mt-3 grid gap-2">
        <button className="btn-secondary min-h-9 justify-start px-2" type="button" onClick={exportWorkspace}>
          <Download size={16} />
          Export backup
        </button>
        <button className="btn-secondary min-h-9 justify-start px-2" type="button" onClick={() => inputRef.current?.click()}>
          <Upload size={16} />
          Import backup
        </button>
        <button className="btn-ghost min-h-9 justify-start px-2" type="button" onClick={onReset}>
          <RotateCcw size={16} />
          Reset demo data
        </button>
      </div>
      {message ? <p className="mt-3 text-xs text-stone-500">{message}</p> : null}
    </section>
  );
}
