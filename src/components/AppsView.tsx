import { ArrowUpDown, Cpu, Gamepad2, LayoutGrid, Package, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, formatMb } from '../api/bridge';
import type { AppCategory, InstalledApp } from '../types';
import { getGameCoverUrl } from '../utils/gameCovers';

interface Props {
  apps: InstalledApp[];
  onRefresh: () => Promise<void>;
}

function AppRowIcon({ app }: { app: InstalledApp }) {
  if (app.icon_base64) {
    return (
      <img
        src={app.icon_base64}
        alt={app.name}
        className="h-9 w-9 shrink-0 rounded-lg border border-[#262E3C] bg-[#0B0D10] object-contain p-0.5"
      />
    );
  }

  const n = app.name.toLowerCase();
  const p = app.publisher.toLowerCase();

  if (app.category === 'Game') {
    const cover = getGameCoverUrl(app);
    if (cover) {
      return (
        <img
          src={cover}
          alt={app.name}
          className="h-9 w-9 shrink-0 rounded-lg border border-[#262E3C] object-cover"
        />
      );
    }
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B6F500]/30 bg-[#B6F500]/15 text-[#B6F500]">
        <Gamepad2 className="h-4 w-4" />
      </div>
    );
  }

  if (app.category === 'Runtime') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/15 text-amber-300">
        <Cpu className="h-4 w-4" />
      </div>
    );
  }

  let bg = 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  if (n.includes('adobe') || p.includes('adobe')) bg = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  else if (n.includes('microsoft') || n.includes('edge') || n.includes('visual studio') || n.includes('copilot'))
    bg = 'bg-blue-500/15 text-blue-300 border-blue-500/30';
  else if (n.includes('discord') || n.includes('steam')) bg = 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
  else if (n.includes('nvidia') || n.includes('obs')) bg = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  else if (n.includes('google') || n.includes('chrome') || n.includes('gemini'))
    bg = 'bg-amber-500/15 text-amber-300 border-amber-500/30';

  const initials = app.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-display text-xs font-bold ${bg}`}
    >
      {initials || <Package className="h-4 w-4" />}
    </div>
  );
}

export function AppsView({ apps, onRefresh }: Props) {
  const [filter, setFilter] = useState<'ALL' | AppCategory>('Game');
  const [sortBy, setSortBy] = useState<'size' | 'name'>('size');
  const [query, setQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ success: boolean; text: string } | null>(null);

  const counts = useMemo(() => {
    return {
      ALL: apps.length,
      Game: apps.filter((a) => a.category === 'Game').length,
      App: apps.filter((a) => a.category === 'App').length,
      Runtime: apps.filter((a) => a.category === 'Runtime').length,
    };
  }, [apps]);

  const totalStorageMb = useMemo(() => apps.reduce((s, a) => s + a.size_mb, 0), [apps]);

  const filtered = useMemo(() => {
    const list = apps.filter((a) => {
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
    return [...list].sort((a, b) =>
      sortBy === 'size'
        ? b.size_mb - a.size_mb || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name)
    );
  }, [apps, filter, query, sortBy]);

  const maxFilteredSize = useMemo(
    () => Math.max(1, ...filtered.map((a) => a.size_mb)),
    [filtered]
  );

  const handleUninstall = async (app: InstalledApp) => {
    const res = await api.uninstallApp(app.uninstall_cmd);
    setStatusMsg({ success: res.success, text: `${app.name}: ${res.message}` });
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      {/* Top Summary Strip (ref_uninstaller_v2) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#202632] bg-[#11141A] px-5 py-3.5">
        <div>
          <h2 className="font-display text-xl font-bold text-white">DESINSTALAR APPS & JOGOS</h2>
          <p className="text-xs text-zinc-400">
            Visualize o peso real de cada programa e desinstale com um clique.
          </p>
        </div>

        <div className="font-mono-tech flex flex-wrap items-center gap-5 text-xs">
          <div>
            <span className="text-zinc-500">Total: </span>
            <strong className="text-white">{apps.length} itens</strong>
          </div>
          <div>
            <span className="text-zinc-500">Espaço Usado: </span>
            <strong className="text-[#B6F500]">{formatMb(totalStorageMb)}</strong>
          </div>
        </div>
      </div>

      {/* Tabs + Search + Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'Game', label: `Jogos (${counts.Game})`, icon: Gamepad2 },
              { id: 'App', label: `Aplicativos (${counts.App})`, icon: LayoutGrid },
              { id: 'Runtime', label: `Runtimes (${counts.Runtime})`, icon: Cpu },
              { id: 'ALL', label: `Todos (${counts.ALL})`, icon: LayoutGrid },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-bold uppercase transition cursor-pointer ${
                  active
                    ? 'border-[#B6F500] bg-[#B6F500] text-[#090B0E]'
                    : 'border-[#222834] bg-[#11141A] text-zinc-400 hover:border-zinc-600 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-60">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar app ou jogo..."
              className="w-full rounded-lg border border-[#222834] bg-[#11141A] py-2 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#B6F500] focus:outline-none"
            />
          </div>

          <button
            onClick={() => setSortBy((s) => (s === 'size' ? 'name' : 'size'))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#222834] bg-[#11141A] px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-[#B6F500]/50 cursor-pointer"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#B6F500]" />
            {sortBy === 'size' ? 'Maior Tamanho' : 'A–Z'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            statusMsg.success
              ? 'border-[#B6F500]/40 bg-[#B6F500]/10 text-zinc-100'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#202632] bg-[#11141A] p-8 text-center text-sm text-zinc-500">
          Nenhum item encontrado para esse filtro.
        </div>
      ) : filter === 'Game' ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filtered.map((game) => {
            const coverUrl = getGameCoverUrl(game);
            return (
              <div
                key={game.id}
                className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-xl border border-[#222834] bg-[#12161D] transition hover:border-[#B6F500]/60"
              >
                {coverUrl && (
                  <img
                    src={coverUrl}
                    alt={game.name}
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E] via-[#090B0E]/45 to-transparent" />

                <span className="absolute right-2 top-2 rounded bg-[#090B0E]/85 px-2 py-0.5 text-[9px] font-bold uppercase text-[#B6F500]">
                  {game.source}
                </span>

                {!coverUrl && (
                  <div className="absolute inset-x-3 top-1/3 text-center font-display text-sm font-bold text-zinc-200">
                    {game.name}
                  </div>
                )}

                <div className="relative z-10 space-y-2 p-2.5">
                  <div>
                    <div className="truncate text-xs font-bold text-white">{game.name}</div>
                    <div className="font-mono-tech text-[10px] text-[#B6F500]">
                      {game.size_mb > 0 ? formatMb(game.size_mb) : game.publisher}
                    </div>
                  </div>
                  <button
                    onClick={() => handleUninstall(game)}
                    className="flex w-full items-center justify-center gap-1 rounded-md border border-red-500/40 bg-red-500/15 py-1 text-[10px] font-bold uppercase text-red-300 transition hover:bg-red-600 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Desinstalar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ref_uninstaller_v2 List with Proportional Size Bars + Real Icons */
        <div className="space-y-2">
          {filtered.map((app) => {
            const pct = app.size_mb > 0 ? Math.max(4, (app.size_mb / maxFilteredSize) * 100) : 0;
            return (
              <div
                key={app.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#202632] bg-[#11141A] px-4 py-3 transition hover:border-[#2E3748]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <AppRowIcon app={app} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">{app.name}</div>
                    <div className="truncate text-[11px] text-zinc-500">
                      {app.publisher} • v{app.version} • {app.source}
                    </div>
                  </div>
                </div>

                {/* Proportional Size Bar (ref_uninstaller_v2) */}
                <div className="hidden w-56 items-center gap-3 md:flex">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#1B202B]">
                    <div
                      className="h-full rounded-full bg-zinc-400/75"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <span className="font-mono-tech w-20 text-right text-xs font-bold text-white">
                    {app.size_mb > 0 ? formatMb(app.size_mb) : '—'}
                  </span>
                  <button
                    onClick={() => handleUninstall(app)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-red-600/85 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Desinstalar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
