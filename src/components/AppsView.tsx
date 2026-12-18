import { AppWindow, Cpu, Gamepad2, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, formatMb } from '../api/bridge';
import type { AppCategory, InstalledApp } from '../types';

interface Props {
  apps: InstalledApp[];
  onRefresh: () => Promise<void>;
}

export function AppsView({ apps, onRefresh }: Props) {
  const [filter, setFilter] = useState<'ALL' | AppCategory>('ALL');
  const [query, setQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      ALL: apps.length,
      Game: apps.filter((a) => a.category === 'Game').length,
      App: apps.filter((a) => a.category === 'App').length,
      Runtime: apps.filter((a) => a.category === 'Runtime').length,
    };
  }, [apps]);

  const filtered = useMemo(() => {
    return apps.filter((a) => {
      if (filter !== 'ALL' && a.category !== filter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          a.name.toLowerCase().includes(q) ||
          a.publisher.toLowerCase().includes(q) ||
          a.source.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [apps, filter, query]);

  const handleUninstall = async (app: InstalledApp) => {
    const res = await api.uninstallApp(app.uninstall_cmd);
    setStatusMsg(`${app.name}: ${res.message}`);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">JOGOS & APLICATIVOS INSTALADOS</h2>
          <p className="text-sm text-zinc-400">
            Jogos (Steam, Epic, Riot) separados automaticamente de aplicativos comuns e runtimes do sistema.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar jogo, app ou launcher..."
            className="w-full rounded-lg border border-[#222834] bg-[#11141A] py-2 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#B6F500] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'ALL', label: `Todos (${counts.ALL})`, icon: AppWindow },
            { id: 'Game', label: `Jogos (${counts.Game})`, icon: Gamepad2 },
            { id: 'App', label: `Aplicativos (${counts.App})`, icon: AppWindow },
            { id: 'Runtime', label: `Runtimes (${counts.Runtime})`, icon: Cpu },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                active
                  ? 'border-[#B6F500] bg-[#B6F500] text-[#0B0D10]'
                  : 'border-[#222834] bg-[#11141A] text-zinc-400 hover:border-zinc-600 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-[#B6F500]/40 bg-[#B6F500]/10 p-3.5 text-sm text-zinc-100">
          {statusMsg}
        </div>
      )}

      {/* List */}
      <div className="overflow-hidden rounded-xl border border-[#222834] bg-[#11141A]">
        <div className="divide-y divide-[#1D222D]">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              Nenhum item encontrado para esse filtro.
            </div>
          ) : (
            filtered.map((app) => (
              <div
                key={app.id}
                className="flex flex-col gap-3 p-4 transition hover:bg-[#161A22] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{app.name}</span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        app.category === 'Game'
                          ? 'bg-[#B6F500]/15 text-[#B6F500]'
                          : app.category === 'Runtime'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {app.category === 'Game' ? 'Jogo' : app.category === 'Runtime' ? 'Runtime' : 'App'}
                    </span>
                    <span className="rounded border border-[#222834] bg-[#0B0D10] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                      {app.source}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-400">
                    {app.publisher} • v{app.version}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="font-mono-tech text-sm font-bold text-zinc-200">
                    {app.size_mb > 0 ? formatMb(app.size_mb) : '—'}
                  </span>
                  <button
                    onClick={() => handleUninstall(app)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-600 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Desinstalar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
