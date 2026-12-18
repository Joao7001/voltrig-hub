import { open } from '@tauri-apps/plugin-shell';
import {
  Cpu,
  Gamepad2,
  HardDrive,
  MemoryStick,
  Monitor,
  Settings,
  Trash2,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatBytes, formatMb, isTauriRuntime } from '../api/bridge';
import type { HardwareTelemetry, HubTab, InstalledApp, JunkCategory } from '../types';
import { getGameBannerUrl, getGameCoverUrl } from '../utils/gameCovers';
import { CircularGauge } from './Charts';

interface Props {
  telemetry: HardwareTelemetry | null;
  ramHistory: number[];
  cpuHistory: number[];
  pingMs: number | null;
  junk: JunkCategory[];
  games: InstalledApp[];
  appsCount: number;
  driversCount: number;
  onNavigate: (tab: HubTab) => void;
  onQuickOptimizeRam: () => void;
  optimizingRam: boolean;
}

export function DashboardView({
  telemetry,
  cpuHistory,
  pingMs,
  junk,
  games,
  appsCount,
  driversCount,
  onNavigate,
  onQuickOptimizeRam,
  optimizingRam,
}: Props) {
  const sortedGames = useMemo(
    () => [...games].sort((a, b) => b.size_mb - a.size_mb),
    [games]
  );
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [boostNotice, setBoostNotice] = useState<string | null>(null);

  const featuredGame =
    sortedGames.find((g) => g.id === selectedGameId) ?? sortedGames[0] ?? null;

  const totalJunkBytes = junk.reduce((acc, item) => acc + item.size_bytes, 0);

  const handleBoostAndLaunch = async () => {
    await onQuickOptimizeRam();
    if (featuredGame && featuredGame.id.startsWith('steam-') && isTauriRuntime()) {
      const appid = featuredGame.id.replace('steam-', '');
      try {
        await open(`steam://rungameid/${appid}`);
        setBoostNotice(`RAM otimizada! Iniciando ${featuredGame.name}...`);
        return;
      } catch {
        // fallback to notice below
      }
    }
    setBoostNotice(
      featuredGame
        ? `RAM otimizada! ${featuredGame.name} pronto para jogar.`
        : 'Memória RAM otimizada para jogar!'
    );
  };

  // Mini CPU sparkline path
  const cpuPts = cpuHistory.length > 1 ? cpuHistory : [10, 14];
  const cpuCoords = cpuPts
    .map((v, i) => {
      const x = (i / Math.max(1, cpuPts.length - 1)) * 90;
      const y = 24 - (Math.min(100, Math.max(0, v)) / 100) * 20 - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const bannerUrl = featuredGame ? getGameBannerUrl(featuredGame) : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* LEFT 8 COLS: Featured Game Hero + My Library Strip */}
      <div className="space-y-5 lg:col-span-8">
        {/* Cinematic Featured Game Banner */}
        <div className="relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-xl border border-[#222834] bg-[#11151C] p-6">
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt={featuredGame?.name ?? 'VoltRig'}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-75 transition duration-500"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090B0E] via-[#090B0E]/75 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E] via-[#090B0E]/30 to-transparent" />

          <div className="relative z-10 max-w-xl space-y-3">
            {featuredGame ? (
              <>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                  <span className="rounded bg-[#B6F500]/15 px-2.5 py-1 text-[#B6F500] border border-[#B6F500]/30">
                    ✓ PRONTO PARA OTIMIZAR
                  </span>
                  <span className="rounded bg-[#151A22]/90 px-2.5 py-1 text-zinc-200 border border-[#272E3C]">
                    {featuredGame.source}
                  </span>
                  {featuredGame.size_mb > 0 && (
                    <span className="font-mono-tech rounded bg-[#151A22]/90 px-2.5 py-1 text-zinc-300 border border-[#272E3C]">
                      {formatMb(featuredGame.size_mb)}
                    </span>
                  )}
                  <span className="font-mono-tech rounded bg-[#151A22]/90 px-2.5 py-1 text-[#B6F500] border border-[#272E3C]">
                    PING: {pingMs != null ? `${pingMs} ms` : '—'}
                  </span>
                </div>

                <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white drop-shadow">
                  {featuredGame.name}
                </h1>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={handleBoostAndLaunch}
                    disabled={optimizingRam}
                    className="inline-flex items-center gap-2.5 rounded-lg bg-[#B6F500] px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-[#090B0E] shadow-[0_0_28px_rgba(182,245,0,0.25)] transition hover:bg-[#c8ff26] disabled:opacity-60 cursor-pointer"
                  >
                    <Zap className="h-4 w-4 fill-current" />
                    {optimizingRam ? 'OTIMIZANDO...' : 'BOOST & JOGAR'}
                  </button>

                  <button
                    onClick={() => onNavigate('apps')}
                    title="Gerenciar / Desinstalar"
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#2C3444] bg-[#141820]/90 text-zinc-300 transition hover:border-[#B6F500]/50 hover:text-white cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                </div>

                {boostNotice && (
                  <div className="text-xs font-semibold text-[#B6F500]">{boostNotice}</div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <h1 className="font-display text-3xl font-extrabold text-white">
                  VOLTRIG GAMING HUB
                </h1>
                <p className="text-sm text-zinc-400">
                  Otimize sua memória RAM, limpe arquivos pesados e monitore temperaturas em tempo real.
                </p>
                <button
                  onClick={handleBoostAndLaunch}
                  disabled={optimizingRam}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#B6F500] px-5 py-2.5 font-display text-sm font-extrabold uppercase text-[#090B0E] cursor-pointer"
                >
                  <Zap className="h-4 w-4 fill-current" />
                  GAME BOOST
                </button>
              </div>
            )}
          </div>
        </div>

        {/* My Library & Games Horizontal Tiles */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gamepad2 className="h-4 w-4 text-[#B6F500]" />
              <h2 className="font-display text-xs font-bold uppercase tracking-widest text-zinc-300">
                MEUS JOGOS ({sortedGames.length})
              </h2>
            </div>
            <button
              onClick={() => onNavigate('apps')}
              className="text-xs font-semibold text-[#B6F500] hover:underline cursor-pointer"
            >
              Desinstalar Apps ({sortedGames.length} jogos & {appsCount} apps) →
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {sortedGames.slice(0, 6).map((game) => {
              const cover = getGameCoverUrl(game);
              const isSelected = featuredGame?.id === game.id;
              return (
                <div
                  key={game.id}
                  onClick={() => {
                    setSelectedGameId(game.id);
                    setBoostNotice(null);
                  }}
                  className={`group cursor-pointer overflow-hidden rounded-lg border bg-[#12161D] transition ${
                    isSelected
                      ? 'border-[#B6F500] ring-1 ring-[#B6F500]/40'
                      : 'border-[#222834] hover:border-[#B6F500]/50'
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B0D10]">
                    {cover ? (
                      <img
                        src={cover}
                        alt={game.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-display text-xs font-bold text-zinc-500">
                        {game.source}
                      </div>
                    )}
                  </div>
                  <div className="p-2">
                    <div className="truncate text-[11px] font-bold text-white group-hover:text-[#B6F500]">
                      {game.name}
                    </div>
                    <div className="font-mono-tech text-[10px] text-zinc-500">
                      {game.size_mb > 0 ? formatMb(game.size_mb) : game.source}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT 4 COLS: Live Telemetry & Quick Cleanup Panel */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#202632] bg-[#11141A] p-4 lg:col-span-4">
        <div className="flex items-center justify-between">
          <span className="font-display text-xs font-bold uppercase tracking-widest text-zinc-300">
            TELEMETRIA AO VIVO
          </span>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#B6F500]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B6F500]" />
            TEMPO REAL
          </span>
        </div>

        {/* CPU */}
        <div
          onClick={() => onNavigate('thermals')}
          className="cursor-pointer rounded-lg border border-[#1E2430] bg-[#0B0D10] p-3.5 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <Cpu className="h-3.5 w-3.5 text-[#B6F500]" />
              CPU
            </span>
            <svg viewBox="0 0 90 24" className="h-5 w-20">
              <polyline fill="none" stroke="#B6F500" strokeWidth="1.75" points={cpuCoords} />
            </svg>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tech text-2xl font-extrabold text-white">
              {telemetry ? `${telemetry.cpu_usage_percent}%` : '—'}
            </span>
            <span className="font-mono-tech text-[11px] text-zinc-400">
              {telemetry ? `${telemetry.cpu_freq_mhz} MHz` : ''}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1B202B]">
            <div
              className="h-full rounded-full bg-[#B6F500] transition-all duration-300"
              style={{ width: `${Math.min(100, telemetry?.cpu_usage_percent ?? 0)}%` }}
            />
          </div>
        </div>

        {/* GPU */}
        <div
          onClick={() => onNavigate('thermals')}
          className="cursor-pointer rounded-lg border border-[#1E2430] bg-[#0B0D10] p-3.5 transition hover:border-[#38BDF8]/40"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <Monitor className="h-3.5 w-3.5 text-[#38BDF8]" />
              GPU
            </span>
            <span className="font-mono-tech text-[11px] text-zinc-400">
              Uso: {telemetry?.gpu?.usage_percent ?? 0}%
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tech text-2xl font-extrabold text-white">
              {telemetry?.gpu?.temp_c != null ? `${telemetry.gpu.temp_c.toFixed(0)}°C` : 'N/D'}
            </span>
            <span className="max-w-[160px] truncate text-[11px] text-zinc-400">
              {telemetry?.gpu?.name ?? 'Integrada'}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1B202B]">
            <div
              className="h-full rounded-full bg-[#38BDF8] transition-all duration-300"
              style={{ width: `${Math.min(100, telemetry?.gpu?.temp_c ?? 0)}%` }}
            />
          </div>
        </div>

        {/* RAM */}
        <div
          onClick={() => onNavigate('memory')}
          className="flex cursor-pointer items-center justify-between rounded-lg border border-[#1E2430] bg-[#0B0D10] p-3.5 transition hover:border-[#B6F500]/40"
        >
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <MemoryStick className="h-3.5 w-3.5 text-[#B6F500]" />
              RAM
            </div>
            <div className="font-mono-tech mt-1 text-2xl font-extrabold text-white">
              {telemetry ? `${Math.round(telemetry.ram_used_percent)}%` : '—'}
            </div>
            <div className="font-mono-tech text-[11px] text-zinc-400">
              {telemetry ? `${telemetry.ram_used_gb} / ${telemetry.ram_total_gb} GB` : '—'}
            </div>
          </div>
          <CircularGauge
            value={telemetry?.ram_used_percent ?? 0}
            size={64}
            strokeWidth={6}
            label={`${Math.round(telemetry?.ram_used_percent ?? 0)}%`}
          />
        </div>

        {/* Quick Cleanup */}
        <div className="rounded-lg border border-[#1E2430] bg-[#0B0D10] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-zinc-300">
              <Trash2 className="h-3.5 w-3.5 text-[#B6F500]" />
              Limpeza Rápida
            </span>
            <span className="font-mono-tech font-bold text-[#B6F500]">
              {formatBytes(totalJunkBytes)}
            </span>
          </div>
          <button
            onClick={() => onNavigate('cleaner')}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-[#B6F500]/40 bg-[#B6F500]/10 py-2 text-xs font-bold uppercase text-[#B6F500] transition hover:bg-[#B6F500] hover:text-[#090B0E] cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            Abrir Limpeza
          </button>
        </div>

        {/* Internet Ping */}
        <div className="flex items-center justify-between rounded-lg border border-[#1E2430] bg-[#0B0D10] px-3.5 py-2.5 text-xs">
          <span className="text-zinc-300 font-semibold">Ping Internet</span>
          <span className="font-mono-tech font-bold text-[#B6F500]">
            {pingMs != null
              ? `${pingMs} ms (${pingMs <= 40 ? 'Excelente' : pingMs <= 90 ? 'Bom' : 'Alto'})`
              : 'Sem conexão'}
          </span>
        </div>

        {/* Drivers Footer Pill */}
        <button
          onClick={() => onNavigate('drivers')}
          className="flex items-center justify-between rounded-lg border border-[#1E2430] bg-[#0B0D10] px-3.5 py-2.5 text-xs transition hover:border-[#B6F500]/40 cursor-pointer"
        >
          <span className="flex items-center gap-2 text-zinc-300">
            <HardDrive className="h-3.5 w-3.5 text-[#B6F500]" />
            Drivers ({driversCount})
          </span>
          <span className="font-semibold text-[#B6F500]">Verificar →</span>
        </button>
      </div>
    </div>
  );
}
