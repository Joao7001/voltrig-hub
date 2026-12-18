import {
  Flame,
  Gamepad2,
  HardDrive,
  MemoryStick,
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

  const pts = ramHistory.length > 1 ? ramHistory : [50, 50];
  const sparkCoords = pts
    .map((v, i) => {
      const x = (i / Math.max(1, pts.length - 1)) * 200;
      const y = 32 - (Math.min(100, Math.max(0, v)) / 100) * 26 - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-5">
      {/* Top Row: Prominent GAME BOOST + Rig Status */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <button
          onClick={onQuickOptimizeRam}
          disabled={optimizingRam}
          className="group flex items-center justify-between rounded-xl bg-[#B6F500] px-6 py-5 text-left text-[#090B0E] transition hover:bg-[#c8ff26] disabled:opacity-60 lg:col-span-6 cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#090B0E]/15">
              <Zap className="h-6 w-6 fill-current" />
            </div>
            <div>
              <div className="font-display text-xl font-extrabold tracking-wide">
                {optimizingRam ? 'OTIMIZANDO MEMÓRIA...' : 'GAME BOOST'}
              </div>
              <div className="text-xs font-semibold text-[#090B0E]/75">
                Liberar RAM ociosa e preparar o PC para jogar
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono-tech text-xl font-extrabold">{freeRamGb} GB</div>
            <div className="text-[11px] font-bold uppercase opacity-75">RAM Livre</div>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl border border-[#202632] bg-[#11141A] px-5 py-4 lg:col-span-6">
          <div>
            <div className="text-[11px] text-zinc-500">Processador</div>
            <div className="truncate text-xs font-semibold text-white">
              {telemetry?.cpu_brand ?? 'Detectando...'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-zinc-500">Placa de Vídeo</div>
            <div className="truncate text-xs font-semibold text-white">
              {telemetry?.gpu?.name ?? 'GPU Integrada'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-zinc-500">Sistema</div>
            <div className="truncate text-xs font-semibold text-zinc-300">
              {telemetry?.os_name ?? '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-zinc-500">Status Térmico</div>
            <div className="font-mono-tech text-xs font-bold text-[#B6F500]">
              {maxTemp > 0 ? `${maxTemp.toFixed(1)}°C • ${maxTemp >= 80 ? 'Quente' : 'Estável'}` : 'Estável'}
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section: My Games Grid (Steam / Epic / Riot) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-[#B6F500]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-zinc-200">
              Meus Jogos Detectados ({games.length})
            </h2>
          </div>
          <button
            onClick={() => onNavigate('apps')}
            className="text-xs font-semibold text-[#B6F500] hover:underline cursor-pointer"
          >
            Gerenciar jogos & {appsCount} apps →
          </button>
        </div>

        {games.length === 0 ? (
          <div className="rounded-xl border border-[#202632] bg-[#11141A] p-6 text-center text-sm text-zinc-400">
            Nenhum jogo detectado ainda. Clique em <strong>Jogos & Apps</strong> para ver todos os programas instalados.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {games.slice(0, 8).map((game) => (
              <div
                key={game.id}
                onClick={() => onNavigate('apps')}
                className="group cursor-pointer rounded-xl border border-[#202632] bg-[#12161D] p-4 transition hover:border-[#B6F500]/50 hover:bg-[#171C26]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded bg-[#B6F500]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#B6F500]">
                    {game.source}
                  </span>
                  <span className="font-mono-tech text-xs font-semibold text-zinc-400">
                    {game.size_mb > 0 ? formatMb(game.size_mb) : '—'}
                  </span>
                </div>
                <div className="mt-3 truncate font-display text-base font-bold text-white group-hover:text-[#B6F500]">
                  {game.name}
                </div>
                <div className="mt-1 truncate text-[11px] text-zinc-500">
                  {game.publisher}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Row: 4 Compact Utility Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold uppercase text-zinc-300">Limpeza Rápida</span>
            <Trash2 className="h-4 w-4 text-[#B6F500]" />
          </div>
          <div className="my-2">
            <div className="font-mono-tech text-lg font-bold text-white">{formatBytes(totalJunkBytes)}</div>
            <div className="text-[11px] text-zinc-500">Lixo temporário seguro</div>
          </div>
          <button
            onClick={() => onNavigate('cleaner')}
            className="w-full rounded-md border border-[#2A3241] bg-[#161A22] py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#B6F500]/50 hover:text-white cursor-pointer"
          >
            Abrir Limpeza
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold uppercase text-zinc-300">Tuner de RAM</span>
            <MemoryStick className="h-4 w-4 text-[#B6F500]" />
          </div>
          <div className="my-2">
            <svg viewBox="0 0 200 32" className="h-8 w-full" preserveAspectRatio="none">
              <polyline fill="none" stroke="#B6F500" strokeWidth="2" points={sparkCoords} />
            </svg>
            <div className="font-mono-tech text-[11px] text-zinc-400">
              {telemetry ? `${telemetry.ram_used_gb} / ${telemetry.ram_total_gb} GB (${telemetry.ram_used_percent}%)` : '—'}
            </div>
          </div>
          <button
            onClick={() => onNavigate('memory')}
            className="w-full rounded-md border border-[#2A3241] bg-[#161A22] py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#B6F500]/50 hover:text-white cursor-pointer"
          >
            Gerenciar Processos
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold uppercase text-zinc-300">Drivers</span>
            <HardDrive className="h-4 w-4 text-[#B6F500]" />
          </div>
          <div className="my-2">
            <div className="font-mono-tech text-lg font-bold text-white">{driversCount} dispositivos</div>
            <div className="text-[11px] text-zinc-500">Windows Update & Oficiais</div>
          </div>
          <button
            onClick={() => onNavigate('drivers')}
            className="w-full rounded-md border border-[#2A3241] bg-[#161A22] py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#B6F500]/50 hover:text-white cursor-pointer"
          >
            Verificar Drivers
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold uppercase text-zinc-300">Temperaturas</span>
            <Flame className="h-4 w-4 text-[#B6F500]" />
          </div>
          <div className="my-2">
            <div className="font-mono-tech text-lg font-bold text-white">
              {maxTemp > 0 ? `${maxTemp.toFixed(1)}°C` : '—'}
            </div>
            <div className="text-[11px] text-zinc-500">
              CPU {telemetry ? `${telemetry.cpu_usage_percent}%` : '—'} • GPU{' '}
              {telemetry?.gpu?.usage_percent != null ? `${telemetry.gpu.usage_percent}%` : 'N/D'}
            </div>
          </div>
          <button
            onClick={() => onNavigate('thermals')}
            className="w-full rounded-md border border-[#2A3241] bg-[#161A22] py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#B6F500]/50 hover:text-white cursor-pointer"
          >
            Ver Sensores
          </button>
        </div>
      </div>
    </div>
  );
}
