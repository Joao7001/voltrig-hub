import {
  Activity,
  Cpu,
  Flame,
  Gamepad2,
  HardDrive,
  MemoryStick,
  Trash2,
  Zap,
} from 'lucide-react';
import { formatBytes } from '../api/bridge';
import type { HardwareTelemetry, HubTab, JunkCategory } from '../types';

interface TelemetryHistory {
  cpu: number[];
  ram: number[];
  gpu: number[];
  temp: number[];
}

interface Props {
  telemetry: HardwareTelemetry | null;
  history: TelemetryHistory;
  junk: JunkCategory[];
  appsCount: number;
  gamesCount: number;
  driversCount: number;
  onNavigate: (tab: HubTab) => void;
  onQuickOptimizeRam: () => void;
  optimizingRam: boolean;
}

function Sparkline({
  data,
  color = '#B6F500',
  max = 100,
}: {
  data: number[];
  color?: string;
  max?: number;
}) {
  const pts = data.length > 1 ? data : [0, 0];
  const w = 220;
  const h = 44;
  const coords = pts.map((v, i) => {
    const x = (i / Math.max(1, pts.length - 1)) * w;
    const clamped = Math.min(max, Math.max(0, v));
    const y = h - (clamped / max) * (h - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-11 w-full overflow-visible" preserveAspectRatio="none">
      <path d={areaPath} fill={color} fillOpacity="0.12" />
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.75" strokeLinejoin="round" />
    </svg>
  );
}

export function DashboardView({
  telemetry,
  history,
  junk,
  appsCount,
  gamesCount,
  driversCount,
  onNavigate,
  onQuickOptimizeRam,
  optimizingRam,
}: Props) {
  const totalJunkBytes = junk.reduce((acc, item) => acc + item.size_bytes, 0);
  const maxTemp = telemetry?.sensors.reduce((m, s) => Math.max(m, s.temp_c), 0) ?? 0;

  return (
    <div className="space-y-4">
      {/* Compact Hardware Header Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#222834] bg-[#11141A] px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="font-display text-sm font-bold uppercase tracking-wider text-white">
            PAINEL DE HARDWARE
          </span>
          <span className="text-zinc-600">|</span>
          <span className="font-mono-tech text-zinc-300">
            {telemetry?.cpu_brand ?? 'Detectando CPU...'}
          </span>
          <span className="text-zinc-600">•</span>
          <span className="font-mono-tech text-zinc-400">
            {telemetry?.gpu?.name ?? 'GPU Integrada'}
          </span>
          <span className="text-zinc-600">•</span>
          <span className="font-mono-tech text-zinc-500">{telemetry?.os_name ?? ''}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            onClick={onQuickOptimizeRam}
            disabled={optimizingRam}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#B6F500] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0B0D10] transition hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            {optimizingRam ? 'Otimizando...' : 'Liberar RAM'}
          </button>
          <button
            onClick={() => onNavigate('cleaner')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A3241] bg-[#161A22] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-[#B6F500]/50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5 text-[#B6F500]" />
            Limpar {formatBytes(totalJunkBytes)}
          </button>
        </div>
      </div>

      {/* 4 Live Telemetry Graphs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div
          onClick={() => onNavigate('thermals')}
          className="cursor-pointer rounded-lg border border-[#222834] bg-[#11141A] p-4 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              CPU
            </span>
            <Cpu className="h-4 w-4 text-[#B6F500]" />
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tech text-2xl font-bold text-white">
              {telemetry ? `${telemetry.cpu_usage_percent}%` : '—'}
            </span>
            <span className="font-mono-tech text-[11px] text-zinc-500">
              {telemetry ? `${telemetry.cpu_freq_mhz} MHz` : ''}
            </span>
          </div>
          <div className="mt-2">
            <Sparkline data={history.cpu} color="#B6F500" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('memory')}
          className="cursor-pointer rounded-lg border border-[#222834] bg-[#11141A] p-4 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              MEMÓRIA RAM
            </span>
            <MemoryStick className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tech text-2xl font-bold text-white">
              {telemetry ? `${telemetry.ram_used_percent}%` : '—'}
            </span>
            <span className="font-mono-tech text-[11px] text-zinc-500">
              {telemetry ? `${telemetry.ram_used_gb}/${telemetry.ram_total_gb} GB` : ''}
            </span>
          </div>
          <div className="mt-2">
            <Sparkline data={history.ram} color="#38BDF8" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('thermals')}
          className="cursor-pointer rounded-lg border border-[#222834] bg-[#11141A] p-4 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              GPU
            </span>
            <Activity className="h-4 w-4 text-[#22C55E]" />
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tech text-2xl font-bold text-white">
              {telemetry?.gpu?.usage_percent != null ? `${telemetry.gpu.usage_percent}%` : 'N/D'}
            </span>
            <span className="font-mono-tech text-[11px] text-zinc-500">
              {telemetry?.gpu?.vram_used_mb != null
                ? `${Math.round(telemetry.gpu.vram_used_mb)} MB VRAM`
                : 'Integrada'}
            </span>
          </div>
          <div className="mt-2">
            <Sparkline data={history.gpu} color="#22C55E" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('thermals')}
          className="cursor-pointer rounded-lg border border-[#222834] bg-[#11141A] p-4 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              TEMPERATURA
            </span>
            <Flame
              className={`h-4 w-4 ${
                maxTemp >= 82 ? 'text-red-400' : maxTemp >= 70 ? 'text-amber-400' : 'text-[#F59E0B]'
              }`}
            />
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-tech text-2xl font-bold text-white">
              {maxTemp > 0 ? `${maxTemp.toFixed(1)}°C` : 'N/D'}
            </span>
            <span className="font-mono-tech text-[11px] text-zinc-500">
              {telemetry?.sensors.length ?? 0} sensores
            </span>
          </div>
          <div className="mt-2">
            <Sparkline
              data={history.temp}
              color={maxTemp >= 82 ? '#EF4444' : '#F59E0B'}
              max={100}
            />
          </div>
        </div>
      </div>

      {/* Lower Split: Live Core Grid + Storage / Tools */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: CPU Cores & Disks */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-lg border border-[#222834] bg-[#11141A] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-zinc-300">
                Uso por Núcleo / Thread
              </span>
              <span className="font-mono-tech text-[11px] text-zinc-500">
                {telemetry?.cpu_cores_usage.length ?? 0} threads
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {(telemetry?.cpu_cores_usage ?? []).map((u, i) => (
                <div key={i} className="rounded border border-[#1E2430] bg-[#0B0D10] px-2 py-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono-tech text-zinc-500">T{i}</span>
                    <span className="font-mono-tech font-bold text-zinc-200">{Math.round(u)}%</span>
                  </div>
                  <div className="mt-1 h-1 w-full bg-[#1B202A]">
                    <div
                      className="h-full bg-[#B6F500] transition-all duration-300"
                      style={{ width: `${Math.min(100, u)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#222834] bg-[#11141A] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-zinc-300">
                Armazenamento
              </span>
              <button
                onClick={() => onNavigate('cleaner')}
                className="text-[11px] font-semibold text-[#B6F500] hover:underline cursor-pointer"
              >
                Analisar arquivos →
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(telemetry?.disks ?? []).map((d, i) => (
                <div key={i} className="rounded border border-[#1E2430] bg-[#0B0D10] p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{d.mount_point}</span>
                    <span className="font-mono-tech text-[#B6F500]">{d.free_gb} GB livres</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full bg-[#1B202A]">
                    <div
                      className="h-full bg-[#B6F500]"
                      style={{ width: `${Math.min(100, d.used_percent)}%` }}
                    />
                  </div>
                  <div className="font-mono-tech mt-1.5 text-[10px] text-zinc-500">
                    {d.used_percent}% de {d.total_gb} GB
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Actionable System Modules */}
        <div className="space-y-3 lg:col-span-5">
          <button
            onClick={() => onNavigate('cleaner')}
            className="flex w-full items-center justify-between rounded-lg border border-[#222834] bg-[#11141A] p-4 text-left transition hover:border-[#B6F500]/50 cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="rounded-md border border-[#222834] bg-[#0B0D10] p-2.5 text-[#B6F500]">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <div className="font-display text-sm font-bold text-white">Limpeza de Temporários</div>
                <div className="text-xs text-zinc-400">Caches e arquivos pesados escolhidos</div>
              </div>
            </div>
            <span className="font-mono-tech text-sm font-bold text-[#B6F500]">
              {formatBytes(totalJunkBytes)}
            </span>
          </button>

          <button
            onClick={() => onNavigate('apps')}
            className="flex w-full items-center justify-between rounded-lg border border-[#222834] bg-[#11141A] p-4 text-left transition hover:border-[#B6F500]/50 cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="rounded-md border border-[#222834] bg-[#0B0D10] p-2.5 text-[#B6F500]">
                <Gamepad2 className="h-4 w-4" />
              </div>
              <div>
                <div className="font-display text-sm font-bold text-white">Jogos & Aplicativos</div>
                <div className="text-xs text-zinc-400">Steam, Epic, Riot e programas</div>
              </div>
            </div>
            <span className="font-mono-tech text-xs font-bold text-zinc-200">
              {gamesCount} jogos / {appsCount} apps
            </span>
          </button>

          <button
            onClick={() => onNavigate('drivers')}
            className="flex w-full items-center justify-between rounded-lg border border-[#222834] bg-[#11141A] p-4 text-left transition hover:border-[#B6F500]/50 cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="rounded-md border border-[#222834] bg-[#0B0D10] p-2.5 text-[#B6F500]">
                <HardDrive className="h-4 w-4" />
              </div>
              <div>
                <div className="font-display text-sm font-bold text-white">Drivers & Firmware</div>
                <div className="text-xs text-zinc-400">Windows Update, Winget e fabricantes</div>
              </div>
            </div>
            <span className="font-mono-tech text-xs font-bold text-zinc-200">
              {driversCount} dispositivos
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
