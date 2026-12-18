import {
  Check,
  Cpu,
  Flame,
  HardDrive,
  MemoryStick,
  Play,
  Trash2,
  Zap,
} from 'lucide-react';
import { formatBytes, formatMb } from '../api/bridge';
import type { HardwareTelemetry, HubTab, InstalledApp, JunkCategory } from '../types';

interface Props {
  telemetry: HardwareTelemetry | null;
  ramHistory: number[];
  junk: JunkCategory[];
  games: InstalledApp[];
  appsCount: number;
  driversCount: number;
  onNavigate: (tab: HubTab) => void;
  onQuickOptimizeRam: () => void;
  optimizingRam: boolean;
}

function getGameCoverUrl(game: InstalledApp): string | null {
  if (game.id.startsWith('steam-')) {
    const appid = game.id.replace('steam-', '');
    if (/^\d+$/.test(appid)) {
      return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/library_600x900.jpg`;
    }
  }
  return null;
}

export function DashboardView({
  telemetry,
  ramHistory,
  junk,
  games,
  appsCount,
  driversCount,
  onNavigate,
  onQuickOptimizeRam,
  optimizingRam,
}: Props) {
  const totalJunkBytes = junk.reduce((acc, item) => acc + item.size_bytes, 0);
  const maxTemp = telemetry?.sensors.reduce((m, s) => Math.max(m, s.temp_c), 0) ?? 0;
  const freeRamGb = telemetry
    ? Math.max(0, telemetry.ram_total_gb - telemetry.ram_used_gb).toFixed(1)
    : '—';

  const pts = ramHistory.length > 1 ? ramHistory : [45, 46];
  const coords = pts.map((v, i) => {
    const x = (i / Math.max(1, pts.length - 1)) * 200;
    const y = 34 - (Math.min(100, Math.max(0, v)) / 100) * 28 - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L 200,34 L 0,34 Z`;

  return (
    <div className="space-y-6">
      {/* Hero Row matching V2 Reference: Centered GAME BOOST + Rig Status */}
      <div className="mx-auto flex max-w-4xl flex-col items-stretch justify-center gap-4 md:flex-row">
        <div className="flex flex-1 flex-col items-center">
          <button
            onClick={onQuickOptimizeRam}
            disabled={optimizingRam}
            className="flex w-full flex-1 items-center justify-center gap-4 rounded-xl bg-[#B6F500] px-7 py-5 text-[#090B0E] shadow-[0_0_32px_rgba(182,245,0,0.22)] transition hover:bg-[#c6ff1a] disabled:opacity-60 cursor-pointer"
          >
            <Zap className="h-7 w-7 fill-current shrink-0" />
            <div className="text-left">
              <div className="font-display text-2xl font-extrabold tracking-wide leading-none">
                {optimizingRam ? 'OTIMIZANDO...' : 'GAME BOOST'}
              </div>
              <div className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#090B0E]/75">
                {optimizingRam ? 'Liberando memória RAM' : 'Sistema pronto para otimizar'}
              </div>
            </div>
          </button>
          <div className="font-mono-tech mt-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            OTIMIZAR AGORA • LIBERAR RAM OCIOSA
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between rounded-xl border border-[#222834] bg-[#13171F] px-5 py-4 text-xs">
          <div className="flex items-center justify-between py-1">
            <span className="flex items-center gap-2 text-zinc-400">
              <Cpu className="h-3.5 w-3.5 text-zinc-500" />
              Status do Rig:
            </span>
            <span className="font-mono-tech font-bold text-[#B6F500]">OTIMIZADO</span>
          </div>
          <div className="flex items-center justify-between border-t border-[#1D232E] py-1">
            <span className="flex items-center gap-2 text-zinc-400">
              <MemoryStick className="h-3.5 w-3.5 text-zinc-500" />
              RAM Livre:
            </span>
            <span className="font-mono-tech font-bold text-white">{freeRamGb} GB</span>
          </div>
          <div className="flex items-center justify-between border-t border-[#1D232E] py-1">
            <span className="text-zinc-400">Processador:</span>
            <span className="max-w-[200px] truncate font-semibold text-zinc-200">
              {telemetry?.cpu_brand ?? '—'}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#1D232E] py-1">
            <span className="text-zinc-400">Placa de Vídeo:</span>
            <span className="max-w-[200px] truncate font-semibold text-[#B6F500]">
              {telemetry?.gpu?.name ?? 'Integrada'}
            </span>
          </div>
        </div>
      </div>

      {/* MY GAMES — Vertical Poster Cards (matching V2 Reference) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-bold uppercase tracking-widest text-zinc-300">
            MEUS JOGOS ({games.length})
          </h2>
          <button
            onClick={() => onNavigate('apps')}
            className="text-xs font-semibold text-[#B6F500] hover:underline cursor-pointer"
          >
            Ver todos ({games.length} jogos & {appsCount} apps) →
          </button>
        </div>

        {games.length === 0 ? (
          <div className="rounded-xl border border-[#202632] bg-[#12161D] p-6 text-center text-sm text-zinc-400">
            Nenhum jogo detectado ainda. Abra <strong>Jogos</strong> no menu superior para gerenciar seus aplicativos.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {games.slice(0, 6).map((game) => {
              const coverUrl = getGameCoverUrl(game);
              return (
                <div
                  key={game.id}
                  onClick={() => onNavigate('apps')}
                  className="group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-xl border border-[#242B38] bg-[#131821] transition hover:-translate-y-0.5 hover:border-[#B6F500]/60"
                >
                  {/* Poster Artwork or Sleek Fallback */}
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt={game.name}
                      loading="lazy"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : null}

                  {/* Subtle dark bottom gradient for text legibility */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E] via-[#090B0E]/35 to-transparent" />

                  {/* Top-right Badge */}
                  <div className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#B6F500] px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#090B0E] shadow">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                    {game.source}
                  </div>

                  {/* Center fallback title if no cover image */}
                  {!coverUrl && (
                    <div className="absolute inset-x-3 top-1/3 text-center font-display text-base font-bold text-zinc-200">
                      {game.name}
                    </div>
                  )}

                  {/* Bottom Bar */}
                  <div className="absolute inset-x-0 bottom-0 p-2.5">
                    <div className="mb-1.5 inline-block rounded bg-[#090B0E]/85 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white backdrop-blur-sm">
                      {game.size_mb > 0 ? formatMb(game.size_mb) : game.publisher}
                    </div>
                    <div className="flex items-center justify-between gap-1.5 rounded-md bg-[#12161E]/95 px-2 py-1.5 backdrop-blur-sm">
                      <span className="truncate text-[11px] font-bold text-[#B6F500]">
                        {game.name}
                      </span>
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#232A36] text-zinc-200 group-hover:bg-[#B6F500] group-hover:text-[#090B0E]">
                        <Play className="h-2.5 w-2.5 fill-current" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom 4 Utility Cards (matching V2 Reference) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center justify-between rounded-xl border border-[#222834] bg-[#13171F] p-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-xs font-bold uppercase text-white">
              <Trash2 className="h-4 w-4 text-[#B6F500]" />
              SYSTEM CLEANER
            </div>
            <div className="font-mono-tech text-xs font-semibold text-zinc-300">
              {formatBytes(totalJunkBytes)} detectados
            </div>
            <div className="text-[11px] text-zinc-500">Caches seguros</div>
          </div>
          <button
            onClick={() => onNavigate('cleaner')}
            className="shrink-0 rounded-md border border-[#2C3444] bg-[#1A202B] px-3 py-1.5 text-[11px] font-bold uppercase text-white transition hover:border-[#B6F500] hover:text-[#B6F500] cursor-pointer"
          >
            Limpar
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#222834] bg-[#13171F] p-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 font-display text-xs font-bold uppercase text-white">
              <MemoryStick className="h-4 w-4 text-[#B6F500]" />
              RAM TUNER
            </div>
            <svg viewBox="0 0 200 34" className="h-7 w-full" preserveAspectRatio="none">
              <path d={areaPath} fill="#B6F500" fillOpacity="0.16" />
              <path d={linePath} fill="none" stroke="#B6F500" strokeWidth="1.75" />
            </svg>
            <div className="font-mono-tech text-[10px] text-zinc-500">
              {telemetry ? `${telemetry.ram_used_percent}% em uso` : 'Monitorando'}
            </div>
          </div>
          <button
            onClick={() => onNavigate('memory')}
            className="shrink-0 rounded-md border border-[#2C3444] bg-[#1A202B] px-3 py-1.5 text-[11px] font-bold text-white transition hover:border-[#B6F500] hover:text-[#B6F500] cursor-pointer"
          >
            RAM
          </button>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[#222834] bg-[#13171F] p-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-xs font-bold uppercase text-white">
              <HardDrive className="h-4 w-4 text-[#B6F500]" />
              DRIVERS
            </div>
            <div className="text-xs font-semibold text-zinc-200">
              {driversCount} drivers verificados
            </div>
            <div className="text-[11px] text-zinc-500">Windows Update & Oficiais</div>
          </div>
          <button
            onClick={() => onNavigate('drivers')}
            className="shrink-0 rounded-md border border-[#2C3444] bg-[#1A202B] px-3 py-1.5 text-[11px] font-bold text-white transition hover:border-[#B6F500] hover:text-[#B6F500] cursor-pointer"
          >
            Ver
          </button>
        </div>

        <div
          onClick={() => onNavigate('thermals')}
          className="flex cursor-pointer items-center justify-between rounded-xl border border-[#222834] bg-[#13171F] p-4 transition hover:border-[#B6F500]/50"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-xs font-bold uppercase text-white">
              <Flame className="h-4 w-4 text-[#B6F500]" />
              TEMPERATURAS
            </div>
            <div className="font-mono-tech text-xs text-zinc-300">
              CPU <strong className="text-[#B6F500]">{maxTemp > 0 ? `${maxTemp.toFixed(0)}°C` : '—'}</strong>
              {'  |  '}
              GPU <strong className="text-[#B6F500]">
                {telemetry?.gpu?.temp_c != null ? `${telemetry.gpu.temp_c.toFixed(0)}°C` : 'N/D'}
              </strong>
            </div>
            <div className="text-[11px] text-zinc-500">Perfil: Tempo Real</div>
          </div>
        </div>
      </div>
    </div>
  );
}
