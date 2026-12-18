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

  const handleScanLarge = async (overrideMb?: number) => {
    const targetMb = overrideMb ?? minMb;
    setScanningLarge(true);
    try {
      const files = await api.scanLargeFiles(null, targetMb);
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

  const selectedItems = categories.filter((c) => selectedPaths.includes(c.path));
  const totalSelectedBytes = selectedItems.reduce((acc, c) => acc + c.size_bytes, 0);
  const totalSelectedFiles = selectedItems.reduce((acc, c) => acc + c.file_count, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">LIMPEZA & ESPAÇO EM DISCO</h2>
          <p className="text-xs text-zinc-400">
            Remova caches temporários seguros ou encontre arquivos pesados ocupando espaço no PC.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#222834] bg-[#11141A] p-1">
          <button
            onClick={() => setSubTab('junk')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-bold uppercase transition cursor-pointer ${
              subTab === 'junk' ? 'bg-[#B6F500] text-[#090B0E]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Lixo Seguro
          </button>
          <button
            onClick={() => {
              setSubTab('large');
              if (largeFiles.length === 0) handleScanLarge();
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-bold uppercase transition cursor-pointer ${
              subTab === 'large' ? 'bg-[#B6F500] text-[#090B0E]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Arquivos Pesados
          </button>
        </div>
      </div>

      {lastResult && (
        <div className="rounded-lg border border-[#B6F500]/40 bg-[#B6F500]/10 px-4 py-2.5 text-xs text-zinc-100">
          Limpeza concluída: <strong className="font-mono-tech text-[#B6F500]">{lastResult.deleted_files}</strong> arquivos removidos,{' '}
          <strong className="font-mono-tech text-[#B6F500]">{formatBytes(lastResult.freed_bytes)}</strong> liberados.
        </div>
      )}

      {subTab === 'junk' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Compact Categories Table */}
          <div className="overflow-hidden rounded-xl border border-[#202632] bg-[#11141A] lg:col-span-8">
            <div className="divide-y divide-[#1B202B]">
              {categories.map((cat) => {
                const checked = selectedPaths.includes(cat.path);
                return (
                  <div
                    key={cat.id}
                    onClick={() => togglePath(cat.path)}
                    className={`flex cursor-pointer items-center justify-between gap-4 px-4 py-3 transition ${
                      checked ? 'bg-[#151A13]' : 'hover:bg-[#161A22]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {checked ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-[#B6F500]" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-zinc-600" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-white">{cat.name}</span>
                          {cat.safe_by_default && (
                            <span className="rounded bg-[#B6F500]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#B6F500]">
                              Seguro
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-zinc-500">{cat.description}</div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-mono-tech text-sm font-bold text-white">
                        {formatBytes(cat.size_bytes)}
                      </div>
                      <div className="font-mono-tech text-[10px] text-zinc-500">{cat.file_count} arqs</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Sticky Summary & Action Box */}
          <div className="flex flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-5 lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B6F500]">
                <ShieldCheck className="h-4 w-4" />
                Resumo da Limpeza
              </div>

              <div>
                <div className="text-xs text-zinc-400">Espaço a liberar</div>
                <div className="font-mono-tech mt-1 text-3xl font-extrabold text-white">
                  {formatBytes(totalSelectedBytes)}
                </div>
                <div className="font-mono-tech mt-1 text-xs text-zinc-500">
                  {totalSelectedFiles} arquivos em {selectedItems.length} categorias
                </div>
              </div>

              <div className="rounded-lg border border-[#1E2430] bg-[#0B0D10] p-3 text-[11px] text-zinc-400">
                Pastas críticas do sistema (System32, Program Files, Registro) são bloqueadas automaticamente. Senhas e favoritos nunca são apagados.
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <button
                onClick={handleCleanJunk}
                disabled={cleaning || selectedPaths.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B6F500] py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#090B0E] transition hover:bg-[#c8ff26] disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                {cleaning ? 'Limpando...' : 'Limpar Selecionados'}
              </button>
              <button
                onClick={onRefresh}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#262E3C] bg-[#161A22] py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-500 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reescanear Pastas
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#202632] bg-[#11141A] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <FolderSearch className="h-4 w-4 text-[#B6F500]" />
              <span className="text-xs text-zinc-400">Tamanho mínimo:</span>
              {[50, 100, 500, 1000].map((mb) => (
                <button
                  key={mb}
                  onClick={() => {
                    setMinMb(mb);
                    handleScanLarge(mb);
                  }}
                  className={`rounded px-2.5 py-1 font-mono-tech text-xs font-semibold cursor-pointer ${
                    minMb === mb
                      ? 'bg-[#B6F500] text-[#090B0E]'
                      : 'border border-[#262E3C] bg-[#0B0D10] text-zinc-400 hover:text-white'
                  }`}
                >
                  {mb >= 1000 ? '1 GB' : `${mb} MB`}
                </button>
              ))}
              {scanningLarge && <span className="text-xs text-[#B6F500]">Buscando...</span>}
            </div>

            <button
              onClick={handleDeleteLarge}
              disabled={cleaning || selectedLarge.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold uppercase text-white hover:bg-red-500 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Deletar ({selectedLarge.length})
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#202632] bg-[#11141A]">
            {largeFiles.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500">
                Nenhum arquivo acima de {minMb} MB encontrado na pasta do usuário.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#202632] bg-[#0D1015] text-[10px] uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="w-10 px-4 py-2.5"></th>
                    <th className="px-3 py-2.5">Arquivo</th>
                    <th className="px-3 py-2.5">Caminho</th>
                    <th className="px-4 py-2.5 text-right">Tamanho</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A1F29]">
                  {largeFiles.map((f) => {
                    const checked = selectedLarge.includes(f.path);
                    return (
                      <tr
                        key={f.path}
                        onClick={() =>
                          setSelectedLarge((prev) =>
                            prev.includes(f.path) ? prev.filter((p) => p !== f.path) : [...prev, f.path]
                          )
                        }
                        className="cursor-pointer hover:bg-[#161A22]"
                      >
                        <td className="px-4 py-2.5">
                          {checked ? (
                            <CheckSquare className="h-4 w-4 text-red-400" />
                          ) : (
                            <Square className="h-4 w-4 text-zinc-600" />
                          )}
                        </td>
                        <td className="max-w-[240px] truncate px-3 py-2.5 font-semibold text-white">
                          {f.name}
                        </td>
                        <td className="font-mono-tech max-w-[360px] truncate px-3 py-2.5 text-[11px] text-zinc-500">
                          {f.path}
                        </td>
                        <td className="font-mono-tech px-4 py-2.5 text-right font-bold text-[#B6F500]">
                          {formatBytes(f.size_bytes)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
