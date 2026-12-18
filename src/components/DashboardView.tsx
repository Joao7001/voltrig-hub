import { open } from '@tauri-apps/plugin-shell';
import {
  Cpu,
  Gamepad2,
  HardDrive,
  MemoryStick,
  Monitor,
  Play,
  Settings,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, formatBytes, formatMb, isTauriRuntime } from '../api/bridge';
import type { HardwareTelemetry, HubTab, InstalledApp, JunkCategory } from '../types';
import { getGameBannerUrl, getGameCoverUrl } from '../utils/gameCovers';
import { CircularGauge } from './Charts';

interface BoostConfig {
  enabled: boolean;
  freeRam: boolean;
  cleanTemp: boolean;
}

const DEFAULT_BOOST: BoostConfig = {
  enabled: true,
  freeRam: true,
  cleanTemp: false,
};

function loadBoostPrefs(): Record<string, BoostConfig> {
  try {
    const raw = localStorage.getItem('voltrig_boost_prefs_v1');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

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
  onQuickOptimizeRam: () => Promise<void> | void;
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
  const [boostModalOpen, setBoostModalOpen] = useState(false);
  const [boostPrefs, setBoostPrefs] = useState<Record<string, BoostConfig>>(loadBoostPrefs);

  const featuredGame =
    sortedGames.find((g) => g.id === selectedGameId) ?? sortedGames[0] ?? null;

  const currentBoost: BoostConfig = featuredGame
    ? boostPrefs[featuredGame.id] ?? DEFAULT_BOOST
    : DEFAULT_BOOST;

  const updateCurrentBoost = (patch: Partial<BoostConfig>) => {
    if (!featuredGame) return;
    setBoostPrefs((prev) => {
      const next = {
        ...prev,
        [featuredGame.id]: { ...(prev[featuredGame.id] ?? DEFAULT_BOOST), ...patch },
      };
      try {
        localStorage.setItem('voltrig_boost_prefs_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const totalJunkBytes = junk.reduce((acc, item) => acc + item.size_bytes, 0);

  const handleBoostAndLaunch = async () => {
    const actions: string[] = [];

    if (currentBoost.enabled) {
      if (currentBoost.freeRam) {
        await onQuickOptimizeRam();
        actions.push('RAM liberada');
      }
      if (currentBoost.cleanTemp) {
        const safePaths = junk.filter((c) => c.safe_by_default && c.size_bytes > 0).map((c) => c.path);
        if (safePaths.length > 0) {
          await api.cleanJunkPaths(safePaths);
          actions.push('Temporários limpos');
        }
      }
    }

    if (featuredGame && featuredGame.id.startsWith('steam-') && isTauriRuntime()) {
      const appid = featuredGame.id.replace('steam-', '');
      try {
        await open(`steam://rungameid/${appid}`);
        setBoostNotice(
          actions.length > 0
            ? `${actions.join(' + ')}! Iniciando ${featuredGame.name}...`
            : `Iniciando ${featuredGame.name} sem boost...`
        );
        return;
      } catch {
        // fallback below
      }
    }

    setBoostNotice(
      actions.length > 0
        ? `${actions.join(' + ')}! ${featuredGame?.name ?? 'PC'} pronto para jogar.`
        : `${featuredGame?.name ?? 'Jogo'} pronto para iniciar (boost desativado).`
    );
  };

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
    <div className="relative grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
      {/* Boost Configuration Modal */}
      {boostModalOpen && featuredGame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-[#283040] bg-[#11141A] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1E2430] pb-3">
              <div>
                <h3 className="font-display text-base font-bold uppercase text-white">
                  Configurar Boost — {featuredGame.name}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Escolha o que o VoltRig deve fazer ao clicar em Jogar
                </p>
              </div>
              <button
                onClick={() => setBoostModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-[#1B202B] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {/* Master Toggle */}
              <div
                onClick={() => updateCurrentBoost({ enabled: !currentBoost.enabled })}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-[#242B38] bg-[#0B0D10] p-3.5"
              >
                <div>
                  <div className="text-sm font-bold text-white">Ativar Boost neste jogo</div>
                  <div className="text-[11px] text-zinc-400">
                    Desative se quiser apenas abrir o jogo sem otimizar
                  </div>
                </div>
                <div
                  className={`relative h-5 w-9 rounded-full transition ${
                    currentBoost.enabled ? 'bg-[#B6F500]' : 'bg-[#262E3C]'
                  }`}
                >
                  <div
                    className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
                      currentBoost.enabled ? 'left-4.5 bg-[#090B0E]' : 'left-0.5 bg-zinc-400'
                    }`}
                  />
                </div>
              </div>

              {/* Sub-options */}
              <div className={`space-y-2 transition ${currentBoost.enabled ? 'opacity-100' : 'pointer-events-none opacity-40'}`}>
                <div
                  onClick={() => updateCurrentBoost({ freeRam: !currentBoost.freeRam })}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-[#1E2430] bg-[#141820] p-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">Liberar Memória RAM Ociosa</div>
                    <div className="text-[11px] text-zinc-500">
                      Reduz consumo em segundo plano com segurança
                    </div>
                  </div>
                  <div
                    className={`relative h-5 w-9 rounded-full transition ${
                      currentBoost.freeRam ? 'bg-[#B6F500]' : 'bg-[#262E3C]'
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
                        currentBoost.freeRam ? 'left-4.5 bg-[#090B0E]' : 'left-0.5 bg-zinc-400'
                      }`}
                    />
                  </div>
                </div>

                <div
                  onClick={() => updateCurrentBoost({ cleanTemp: !currentBoost.cleanTemp })}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-[#1E2430] bg-[#141820] p-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">Limpar Temporários Seguros</div>
                    <div className="text-[11px] text-zinc-500">
                      Remove arquivos temp antes de iniciar ({formatBytes(totalJunkBytes)})
                    </div>
                  </div>
                  <div
                    className={`relative h-5 w-9 rounded-full transition ${
                      currentBoost.cleanTemp ? 'bg-[#B6F500]' : 'bg-[#262E3C]'
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
                        currentBoost.cleanTemp ? 'left-4.5 bg-[#090B0E]' : 'left-0.5 bg-zinc-400'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setBoostModalOpen(false)}
                className="rounded-lg bg-[#B6F500] px-5 py-2 text-xs font-extrabold uppercase text-[#090B0E] hover:bg-[#c8ff26] cursor-pointer"
              >
                Salvar Preferências
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LEFT 8 COLS: Featured Game Hero + My Library Strip */}
      <div className="flex flex-col justify-between gap-5 lg:col-span-8">
        <div className="relative flex min-h-[380px] flex-1 flex-col justify-end overflow-hidden rounded-xl border border-[#222834] bg-[#11151C] p-7">
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt={featuredGame?.name ?? 'VoltRig'}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-80 transition duration-500"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090B0E] via-[#090B0E]/75 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E] via-[#090B0E]/30 to-transparent" />

          <div className="relative z-10 max-w-xl space-y-3">
            {featuredGame ? (
              <>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                  <span
                    className={`rounded border px-2.5 py-1 ${
                      currentBoost.enabled
                        ? 'border-[#B6F500]/30 bg-[#B6F500]/15 text-[#B6F500]'
                        : 'border-zinc-600/40 bg-zinc-800/70 text-zinc-300'
                    }`}
                  >
                    {currentBoost.enabled ? '✓ BOOST ATIVO' : 'BOOST DESATIVADO'}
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
                    {currentBoost.enabled ? (
                      <Zap className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )}
                    {optimizingRam
                      ? 'OTIMIZANDO...'
                      : currentBoost.enabled
                      ? 'BOOST & JOGAR'
                      : 'JOGAR (SEM BOOST)'}
                  </button>

                  <button
                    onClick={() => setBoostModalOpen(true)}
                    title="Configurar opções de Boost deste jogo"
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#2C3444] bg-[#141820]/90 text-zinc-300 transition hover:border-[#B6F500]/60 hover:text-[#B6F500] cursor-pointer"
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

        {/* My Library & Games Poster Tiles */}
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
                  className={`group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-lg border bg-[#12161D] transition ${
                    isSelected
                      ? 'border-[#B6F500] ring-1 ring-[#B6F500]/40'
                      : 'border-[#222834] hover:border-[#B6F500]/50'
                  }`}
                >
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
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E] via-[#090B0E]/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-2.5">
                    <div className="truncate text-[11px] font-bold text-white group-hover:text-[#B6F500]">
                      {game.name}
                    </div>
                    <div className="font-mono-tech text-[10px] text-zinc-400">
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
          <span className="font-semibold text-zinc-300">Ping Internet</span>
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
