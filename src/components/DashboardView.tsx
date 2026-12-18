import {
  Activity,
  Cpu,
  Flame,
  Gamepad2,
  HardDrive,
  MemoryStick,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import { formatBytes } from '../api/bridge';
import type { HardwareTelemetry, HubTab, JunkCategory } from '../types';

interface Props {
  telemetry: HardwareTelemetry | null;
  junk: JunkCategory[];
  appsCount: number;
  gamesCount: number;
  onNavigate: (tab: HubTab) => void;
  onQuickOptimizeRam: () => void;
  optimizingRam: boolean;
}

export function DashboardView({
  telemetry,
  junk,
  appsCount,
  gamesCount,
  onNavigate,
  onQuickOptimizeRam,
  optimizingRam,
}: Props) {
  const totalJunkBytes = junk.reduce((acc, item) => acc + item.size_bytes, 0);
  const maxTemp = telemetry?.sensors.reduce((m, s) => Math.max(m, s.temp_c), 0) ?? 0;

  const healthScore = (() => {
    let score = 100;
    if (totalJunkBytes > 2_000_000_000) score -= 12;
    else if (totalJunkBytes > 500_000_000) score -= 6;
    if ((telemetry?.ram_used_percent ?? 0) > 80) score -= 15;
    else if ((telemetry?.ram_used_percent ?? 0) > 65) score -= 7;
    if (maxTemp >= 85) score -= 20;
    else if (maxTemp >= 72) score -= 8;
    return Math.max(40, Math.round(score));
  })();

  return (
    <div className="space-y-6">
      {/* Top Status Panel */}
      <div className="rounded-xl border border-[#222834] bg-[#11141A] p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded border border-[#B6F500]/30 bg-[#B6F500]/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#B6F500]">
              <ShieldCheck className="h-3.5 w-3.5" />
              VoltRig Optimizer • Seguro & Offline
            </div>
            <h1 className="font-display text-2xl font-bold tracking-wide text-white">
              STATUS DO RIG: <span className="font-mono-tech text-[#B6F500]">{healthScore}/100</span>
            </h1>
            <p className="text-sm text-zinc-400">
              <span className="text-zinc-200">{telemetry?.os_name ?? 'Detectando sistema...'}</span>
              {' • '}
              <span className="font-mono-tech text-xs text-zinc-400">
                {telemetry?.cpu_brand ?? 'Detectando CPU...'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={onQuickOptimizeRam}
              disabled={optimizingRam}
              className="inline-flex items-center gap-2 rounded-lg bg-[#B6F500] px-4 py-2.5 text-sm font-bold text-[#0B0D10] transition hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
            >
              <Zap className="h-4 w-4" />
              {optimizingRam ? 'OTIMIZANDO...' : 'MODO JOGO (LIBERAR RAM)'}
            </button>
            <button
              onClick={() => onNavigate('cleaner')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2A3241] bg-[#161A22] px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-[#B6F500]/50 hover:text-white cursor-pointer"
            >
              <Trash2 className="h-4 w-4 text-[#B6F500]" />
              Limpar {formatBytes(totalJunkBytes)}
            </button>
          </div>
        </div>
      </div>

      {/* Live Hardware Readouts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          onClick={() => onNavigate('thermals')}
          className="cursor-pointer rounded-xl border border-[#222834] bg-[#11141A] p-5 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
              CPU LOAD
            </span>
            <Cpu className="h-4 w-4 text-[#B6F500]" />
          </div>
          <div className="font-mono-tech mt-3 text-3xl font-bold text-white">
            {telemetry ? `${telemetry.cpu_usage_percent}%` : '—'}
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-sm bg-[#1B202A]">
            <div
              className="h-full bg-[#B6F500] transition-all duration-300"
              style={{ width: `${Math.min(100, telemetry?.cpu_usage_percent ?? 0)}%` }}
            />
          </div>
          <p className="font-mono-tech mt-2 text-[11px] text-zinc-500">
            {telemetry ? `${telemetry.cpu_freq_mhz} MHz • ${telemetry.cpu_cores_usage.length} threads` : 'Lendo...'}
          </p>
        </div>

        <div
          onClick={() => onNavigate('memory')}
          className="cursor-pointer rounded-xl border border-[#222834] bg-[#11141A] p-5 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
              MEMÓRIA RAM
            </span>
            <MemoryStick className="h-4 w-4 text-[#B6F500]" />
          </div>
          <div className="font-mono-tech mt-3 text-3xl font-bold text-white">
            {telemetry ? `${telemetry.ram_used_percent}%` : '—'}
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-sm bg-[#1B202A]">
            <div
              className="h-full bg-[#B6F500] transition-all duration-300"
              style={{ width: `${Math.min(100, telemetry?.ram_used_percent ?? 0)}%` }}
            />
          </div>
          <p className="font-mono-tech mt-2 text-[11px] text-zinc-500">
            {telemetry ? `${telemetry.ram_used_gb} / ${telemetry.ram_total_gb} GB` : 'Lendo...'}
          </p>
        </div>

        <div
          onClick={() => onNavigate('thermals')}
          className="cursor-pointer rounded-xl border border-[#222834] bg-[#11141A] p-5 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
              GPU LOAD
            </span>
            <Activity className="h-4 w-4 text-[#B6F500]" />
          </div>
          <div className="font-mono-tech mt-3 text-3xl font-bold text-white">
            {telemetry?.gpu?.usage_percent != null ? `${telemetry.gpu.usage_percent}%` : 'N/D'}
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-sm bg-[#1B202A]">
            <div
              className="h-full bg-[#B6F500] transition-all duration-300"
              style={{ width: `${Math.min(100, telemetry?.gpu?.usage_percent ?? 10)}%` }}
            />
          </div>
          <p className="mt-2 truncate text-[11px] text-zinc-500">
            {telemetry?.gpu ? telemetry.gpu.name : 'GPU integrada / básica'}
          </p>
        </div>

        <div
          onClick={() => onNavigate('thermals')}
          className="cursor-pointer rounded-xl border border-[#222834] bg-[#11141A] p-5 transition hover:border-[#B6F500]/40"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
              TEMP. PICO
            </span>
            <Flame
              className={`h-4 w-4 ${
                maxTemp >= 82 ? 'text-red-400' : maxTemp >= 70 ? 'text-amber-400' : 'text-[#B6F500]'
              }`}
            />
          </div>
          <div className="font-mono-tech mt-3 text-3xl font-bold text-white">
            {maxTemp > 0 ? `${maxTemp.toFixed(1)}°C` : 'N/D'}
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-sm bg-[#1B202A]">
            <div
              className={`h-full transition-all duration-300 ${
                maxTemp >= 82 ? 'bg-red-500' : maxTemp >= 70 ? 'bg-amber-400' : 'bg-[#B6F500]'
              }`}
              style={{ width: `${Math.min(100, maxTemp)}%` }}
            />
          </div>
          <p className="font-mono-tech mt-2 text-[11px] text-zinc-500">
            {telemetry?.sensors.length ?? 0} sensores ativos
          </p>
        </div>
      </div>

      {/* Module Shortcuts */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          onClick={() => onNavigate('cleaner')}
          className="group flex items-start gap-4 rounded-xl border border-[#222834] bg-[#11141A] p-5 text-left transition hover:border-[#B6F500]/50 cursor-pointer"
        >
          <div className="rounded-lg border border-[#222834] bg-[#161A22] p-3 text-[#B6F500]">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-white group-hover:text-[#B6F500]">
              Limpeza & Arquivos Pesados
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              {formatBytes(totalJunkBytes)} de lixo temporário seguro para remover ou escolha arquivos grandes.
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('apps')}
          className="group flex items-start gap-4 rounded-xl border border-[#222834] bg-[#11141A] p-5 text-left transition hover:border-[#B6F500]/50 cursor-pointer"
        >
          <div className="rounded-lg border border-[#222834] bg-[#161A22] p-3 text-[#B6F500]">
            <Gamepad2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-white group-hover:text-[#B6F500]">
              Biblioteca de Jogos & Apps
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              {gamesCount} jogos e {appsCount} apps separados (Steam, Epic, Riot, Sistema).
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('drivers')}
          className="group flex items-start gap-4 rounded-xl border border-[#222834] bg-[#11141A] p-5 text-left transition hover:border-[#B6F500]/50 cursor-pointer"
        >
          <div className="rounded-lg border border-[#222834] bg-[#161A22] p-3 text-[#B6F500]">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-white group-hover:text-[#B6F500]">
              Drivers Oficiais (Grátis)
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Atualize via Windows Update / Winget e acesse downloads oficiais NVIDIA, AMD e Intel.
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
