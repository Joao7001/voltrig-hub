import { Cpu, Flame, HardDrive, Monitor } from 'lucide-react';
import type { HardwareTelemetry } from '../types';
import { CircularGauge, RollingAreaChart } from './Charts';

interface Props {
  telemetry: HardwareTelemetry | null;
  cpuHistory: number[];
  tempHistory: number[];
  gpuTempHistory: number[];
}

export function ThermalView({ telemetry, cpuHistory, tempHistory, gpuTempHistory }: Props) {
  if (!telemetry) {
    return (
      <div className="rounded-xl border border-[#202632] bg-[#11141A] p-8 text-center text-sm text-zinc-400">
        Lendo sensores de hardware em tempo real...
      </div>
    );
  }

  const cpuHasTemp = telemetry.cpu_temp_c != null;
  const gpuTemp = telemetry.gpu?.temp_c ?? null;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-white">SENSORES, TEMPERATURAS & GPU</h2>
        <p className="text-xs text-zinc-400">
          Leitura em tempo real separada de CPU e GPU, histórico de 60 segundos, VRAM e saúde dos discos.
        </p>
      </div>

      {/* Main 2-Column NZXT CAM Style Grid (ref_thermals_drivers_v2) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column: CPU & GPU Circular Gauges */}
        <div className="space-y-4 lg:col-span-5">
          {/* CPU Card */}
          <div className="rounded-xl border border-[#202632] bg-[#11141A] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#B6F500]" />
                <span className="truncate font-display text-xs font-bold uppercase text-white">
                  CPU — {telemetry.cpu_brand}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <CircularGauge
                value={cpuHasTemp ? (telemetry.cpu_temp_c ?? 0) : telemetry.cpu_usage_percent}
                max={100}
                size={140}
                strokeWidth={11}
                label={cpuHasTemp ? `${telemetry.cpu_temp_c?.toFixed(0)}°C` : `${telemetry.cpu_usage_percent}%`}
                sublabel={cpuHasTemp ? 'Temp. CPU' : 'Uso CPU'}
              />
              <div className="font-mono-tech mt-3 text-[11px] text-zinc-400">
                Uso: <strong className="text-white">{telemetry.cpu_usage_percent}%</strong> • Clock:{' '}
                <strong className="text-white">{telemetry.cpu_freq_mhz} MHz</strong> • Temp:{' '}
                <strong className="text-[#B6F500]">
                  {cpuHasTemp ? `${telemetry.cpu_temp_c?.toFixed(1)}°C` : 'N/D (Sem sensor ACPI)'}
                </strong>
              </div>
            </div>

            {/* Per-Core Mini Bars */}
            <div className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-8 lg:grid-cols-4">
              {telemetry.cpu_cores_usage.slice(0, 16).map((u, i) => (
                <div key={i} className="rounded border border-[#1E2430] bg-[#0B0D10] px-2 py-1">
                  <div className="flex justify-between font-mono-tech text-[9px] text-zinc-500">
                    <span>T{i}</span>
                    <span className="text-zinc-200">{Math.round(u)}%</span>
                  </div>
                  <div className="mt-1 h-1 w-full bg-[#1B202A]">
                    <div className="h-full bg-[#B6F500]" style={{ width: `${Math.min(100, u)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* GPU Card */}
          <div className="rounded-xl border border-[#202632] bg-[#11141A] p-5">
            <div className="mb-3 flex items-center gap-2">
              <Monitor className="h-4 w-4 text-[#38BDF8]" />
              <span className="truncate font-display text-xs font-bold uppercase text-white">
                GPU — {telemetry.gpu?.name ?? 'GPU Integrada'}
              </span>
            </div>

            <div className="flex flex-col items-center">
              <CircularGauge
                value={gpuTemp ?? telemetry.gpu?.usage_percent ?? 0}
                max={100}
                size={140}
                strokeWidth={11}
                color="#38BDF8"
                label={gpuTemp != null ? `${gpuTemp.toFixed(0)}°C` : 'N/D'}
                sublabel="Temp. GPU"
              />
              <div className="font-mono-tech mt-3 text-[11px] text-zinc-400">
                Uso GPU: <strong className="text-white">{telemetry.gpu?.usage_percent ?? 0}%</strong> •{' '}
                VRAM:{' '}
                <strong className="text-white">
                  {telemetry.gpu?.vram_used_mb ?? 0} / {telemetry.gpu?.vram_total_mb ?? 0} MB
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: 60s History Chart + VRAM + Storage */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          {/* Real-Time Temperature / Load History */}
          <div className="flex flex-1 flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-white">
                <Flame className="h-4 w-4 text-[#B6F500]" />
                MONITORAMENTO EM TEMPO REAL (60s)
              </div>
              <span className="font-mono-tech text-[11px] text-zinc-500">
                {telemetry.os_name}
              </span>
            </div>

            {cpuHasTemp || gpuTemp != null ? (
              <RollingAreaChart
                series={[
                  ...(cpuHasTemp ? [{ data: tempHistory, color: '#B6F500', name: 'CPU Temp' }] : []),
                  ...(gpuTemp != null ? [{ data: gpuTempHistory, color: '#38BDF8', name: 'GPU Temp' }] : []),
                ]}
                max={100}
                height={230}
                unit="°C"
              />
            ) : (
              <RollingAreaChart
                series={[{ data: cpuHistory, color: '#B6F500', name: 'Uso CPU' }]}
                max={100}
                height={230}
                unit="%"
              />
            )}
          </div>

          {/* VRAM & Storage Split */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* VRAM */}
            <div className="rounded-xl border border-[#202632] bg-[#11141A] p-5">
              <div className="font-display text-xs font-bold uppercase tracking-wider text-white">
                USO DE VRAM (GPU)
              </div>
              {telemetry.gpu?.vram_total_mb ? (
                <div className="mt-4 space-y-2">
                  <div className="font-mono-tech text-lg font-bold text-white">
                    {telemetry.gpu.vram_used_mb} / {telemetry.gpu.vram_total_mb} MB
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1B202B]">
                    <div
                      className="h-full rounded-full bg-[#38BDF8]"
                      style={{
                        width: `${Math.min(
                          100,
                          ((telemetry.gpu.vram_used_mb ?? 0) / telemetry.gpu.vram_total_mb) * 100
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="font-mono-tech text-[11px] text-zinc-500">
                    {Math.round(((telemetry.gpu.vram_used_mb ?? 0) / telemetry.gpu.vram_total_mb) * 100)}% alocados
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-zinc-400">VRAM dedicada não detectada.</p>
              )}
            </div>

            {/* Disks */}
            <div className="rounded-xl border border-[#202632] bg-[#11141A] p-5">
              <div className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-white">
                <HardDrive className="h-4 w-4 text-[#B6F500]" />
                ARMAZENAMENTO (SSD / HD)
              </div>
              <div className="space-y-3">
                {telemetry.disks.map((d, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-white">
                        {d.mount_point} {d.name ? `(${d.name})` : ''}
                      </span>
                      <span className="font-mono-tech font-bold text-[#B6F500]">{d.used_percent}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#1B202B]">
                      <div
                        className="h-full rounded-full bg-[#B6F500]"
                        style={{ width: `${Math.min(100, d.used_percent)}%` }}
                      />
                    </div>
                    <div className="font-mono-tech mt-1 text-[10px] text-zinc-500">
                      {d.free_gb} GB livres de {d.total_gb} GB
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
