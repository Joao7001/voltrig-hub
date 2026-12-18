import { CheckSquare, FolderSearch, RefreshCw, ShieldCheck, Square, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, formatBytes } from '../api/bridge';
import type { CleanResult, JunkCategory, LargeFileEntry } from '../types';

interface Props {
  categories: JunkCategory[];
  onRefresh: () => Promise<void>;
}

export function CleanerView({ categories, onRefresh }: Props) {
  const [subTab, setSubTab] = useState<'junk' | 'large'>('junk');
  const [selectedPaths, setSelectedPaths] = useState<string[]>(() =>
    categories.filter((c) => c.safe_by_default && c.size_bytes > 0).map((c) => c.path)
  );
  const [cleaning, setCleaning] = useState(false);
  const [lastResult, setLastResult] = useState<CleanResult | null>(null);

  const [largeFiles, setLargeFiles] = useState<LargeFileEntry[]>([]);
  const [scanningLarge, setScanningLarge] = useState(false);
  const [minMb, setMinMb] = useState(100);
  const [selectedLarge, setSelectedLarge] = useState<string[]>([]);

  const togglePath = (path: string) => {
    setSelectedPaths((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const handleCleanJunk = async () => {
    if (selectedPaths.length === 0) return;
    setCleaning(true);
    try {
      const res = await api.cleanJunkPaths(selectedPaths);
      setLastResult(res);
      await onRefresh();
      setSelectedPaths([]);
    } finally {
      setCleaning(false);
    }
  };

  const handleScanLarge = async () => {
    setScanningLarge(true);
    try {
      const files = await api.scanLargeFiles(null, minMb);
      setLargeFiles(files);
      setSelectedLarge([]);
    } finally {
      setScanningLarge(false);
    }
  };

  const handleDeleteLarge = async () => {
    if (selectedLarge.length === 0) return;
    setCleaning(true);
    try {
      const res = await api.cleanJunkPaths(selectedLarge);
      setLastResult(res);
      await handleScanLarge();
    } finally {
      setCleaning(false);
    }
  };

  const totalSelectedBytes = categories
    .filter((c) => selectedPaths.includes(c.path))
    .reduce((acc, c) => acc + c.size_bytes, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">LIMPEZA & ESPAÇO EM DISCO</h2>
          <p className="text-sm text-zinc-400">
            Pastas críticas do sistema são bloqueadas por segurança. Só o que é cache/temporário ou escolhido por você é removido.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#222834] bg-[#11141A] p-1">
          <button
            onClick={() => setSubTab('junk')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              subTab === 'junk' ? 'bg-[#B6F500] text-[#0B0D10]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Lixo Seguro
          </button>
          <button
            onClick={() => {
              setSubTab('large');
              if (largeFiles.length === 0) handleScanLarge();
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              subTab === 'large' ? 'bg-[#B6F500] text-[#0B0D10]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Arquivos Pesados
          </button>
        </div>
      </div>

      {lastResult && (
        <div className="rounded-lg border border-[#B6F500]/40 bg-[#B6F500]/10 p-4 text-sm text-zinc-100">
          Limpeza concluída: <strong className="font-mono-tech text-[#B6F500]">{lastResult.deleted_files}</strong> arquivos removidos,{' '}
          <strong className="font-mono-tech text-[#B6F500]">{formatBytes(lastResult.freed_bytes)}</strong> liberados.
        </div>
      )}

      {subTab === 'junk' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#222834] bg-[#11141A] p-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-[#B6F500]" />
              <div className="text-sm text-zinc-300">
                Selecionado: <strong className="font-mono-tech text-white">{formatBytes(totalSelectedBytes)}</strong>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={onRefresh}
                className="inline-flex items-center gap-2 rounded-lg border border-[#2A3241] bg-[#161A22] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-500 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reescanear
              </button>
              <button
                onClick={handleCleanJunk}
                disabled={cleaning || selectedPaths.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-[#B6F500] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0B0D10] hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {cleaning ? 'Limpando...' : 'Limpar Selecionados'}
              </button>
            </div>
          </div>

          <div className="grid gap-3">
            {categories.map((cat) => {
              const checked = selectedPaths.includes(cat.path);
              return (
                <div
                  key={cat.id}
                  onClick={() => togglePath(cat.path)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
                    checked
                      ? 'border-[#B6F500]/50 bg-[#151A13]'
                      : 'border-[#222834] bg-[#11141A] hover:border-[#323B4D]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {checked ? (
                      <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#B6F500]" />
                    ) : (
                      <Square className="mt-0.5 h-5 w-5 shrink-0 text-zinc-600" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-white">{cat.name}</h3>
                        {cat.safe_by_default && (
                          <span className="rounded border border-[#B6F500]/30 bg-[#B6F500]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#B6F500]">
                            Seguro
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-400">{cat.description}</p>
                      <p className="font-mono-tech mt-1 text-[11px] text-zinc-500">{cat.path}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono-tech text-base font-bold text-white">
                      {formatBytes(cat.size_bytes)}
                    </div>
                    <div className="font-mono-tech text-[11px] text-zinc-500">{cat.file_count} arqs</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#222834] bg-[#11141A] p-4">
            <div className="flex items-center gap-3">
              <FolderSearch className="h-5 w-5 text-[#B6F500]" />
              <label className="text-sm text-zinc-300">
                Mínimo (MB):
                <input
                  type="number"
                  min={10}
                  value={minMb}
                  onChange={(e) => setMinMb(Number(e.target.value) || 50)}
                  className="font-mono-tech ml-2 w-24 rounded-md border border-[#2A3241] bg-[#0B0D10] px-2.5 py-1 text-sm text-white"
                />
              </label>
              <button
                onClick={handleScanLarge}
                disabled={scanningLarge}
                className="rounded-lg border border-[#2A3241] bg-[#161A22] px-3.5 py-1.5 text-xs font-semibold text-white hover:border-[#B6F500]/50 cursor-pointer"
              >
                {scanningLarge ? 'Buscando...' : 'Buscar'}
              </button>
            </div>

            <button
              onClick={handleDeleteLarge}
              disabled={cleaning || selectedLarge.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Deletar Escolhidos ({selectedLarge.length})
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#222834] bg-[#11141A]">
            {largeFiles.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500">
                Nenhum arquivo acima de {minMb} MB encontrado na pasta do usuário.
              </div>
            ) : (
              <div className="divide-y divide-[#1D222D]">
                {largeFiles.map((f) => {
                  const checked = selectedLarge.includes(f.path);
                  return (
                    <div
                      key={f.path}
                      onClick={() =>
                        setSelectedLarge((prev) =>
                          prev.includes(f.path) ? prev.filter((p) => p !== f.path) : [...prev, f.path]
                        )
                      }
                      className="flex cursor-pointer items-center justify-between p-4 hover:bg-[#161A22]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {checked ? (
                          <CheckSquare className="h-5 w-5 shrink-0 text-red-400" />
                        ) : (
                          <Square className="h-5 w-5 shrink-0 text-zinc-600" />
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-medium text-white">{f.name}</div>
                          <div className="font-mono-tech truncate text-xs text-zinc-500">{f.path}</div>
                        </div>
                      </div>
                      <div className="font-mono-tech ml-4 shrink-0 text-sm font-bold text-[#B6F500]">
                        {formatBytes(f.size_bytes)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
