import { Cpu, Flame, HardDrive, Monitor } from 'lucide-react';
import type { HardwareTelemetry } from '../types';

interface Props {
  telemetry: HardwareTelemetry | null;
}

export function ThermalView({ telemetry }: Props) {
  if (!telemetry) {
    return (
      <div className="rounded-xl border border-[#202632] bg-[#11141A] p-8 text-center text-sm text-zinc-400">
        Lendo sensores de hardware em tempo real...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-white">SENSORES, TEMPERATURAS & GPU</h2>
        <p className="text-xs text-zinc-400">
          Monitoramento em tempo real de núcleos da CPU, GPU/VRAM, temperaturas e unidades de armazenamento.
        </p>
      </div>

      {/* Balanced 2x2 Desktop Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* CPU */}
        <div className="rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#B6F500]" />
              <div>
                <h3 className="font-display text-sm font-bold text-white">Processador (CPU)</h3>
                <p className="text-[11px] text-zinc-400">{telemetry.cpu_brand}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono-tech text-xl font-bold text-[#B6F500]">
                {telemetry.cpu_usage_percent}%
              </div>
              <div className="font-mono-tech text-[11px] text-zinc-400">{telemetry.cpu_freq_mhz} MHz</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-4 xl:grid-cols-8">
            {telemetry.cpu_cores_usage.map((usage, i) => (
              <div key={i} className="rounded border border-[#1E2430] bg-[#0B0D10] p-1.5 text-center">
                <div className="font-mono-tech text-[9px] text-zinc-500">T{i}</div>
                <div className="font-mono-tech text-[11px] font-bold text-white">{Math.round(usage)}%</div>
                <div className="mt-1 h-1 w-full bg-[#1B202A]">
                  <div
                    className="h-full bg-[#B6F500] transition-all duration-300"
                    style={{ width: `${Math.min(100, usage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* GPU */}
        <div className="flex flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-[#B6F500]" />
              <div>
                <h3 className="font-display text-sm font-bold text-white">Placa de Vídeo (GPU)</h3>
                <p className="text-[11px] text-zinc-400">
                  {telemetry.gpu?.name ?? 'GPU integrada'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono-tech text-xl font-bold text-[#B6F500]">
                {telemetry.gpu?.usage_percent != null ? `${telemetry.gpu.usage_percent}%` : '—'}
              </div>
              <div className="font-mono-tech text-[11px] text-zinc-400">
                {telemetry.gpu?.temp_c != null ? `${telemetry.gpu.temp_c}°C` : 'Temp N/D'}
              </div>
            </div>
          </div>

          {telemetry.gpu?.vram_total_mb ? (
            <div className="mt-4 space-y-1.5 rounded-lg border border-[#1E2430] bg-[#0B0D10] p-3">
              <div className="font-mono-tech flex justify-between text-[11px] text-zinc-400">
                <span>VRAM EM USO</span>
                <span className="font-bold text-white">
                  {telemetry.gpu.vram_used_mb} / {telemetry.gpu.vram_total_mb} MB
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-sm bg-[#1B202A]">
                <div
                  className="h-full bg-[#B6F500]"
                  style={{
                    width: `${Math.min(
                      100,
                      ((telemetry.gpu.vram_used_mb ?? 0) / telemetry.gpu.vram_total_mb) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xs text-zinc-400">
              Telemetria completa exibida automaticamente em GPUs NVIDIA dedicadas.
            </p>
          )}
        </div>

        {/* Thermal Sensors */}
        <div className="rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <div className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-white">
            <Flame className="h-4 w-4 text-[#B6F500]" />
            Sensores de Temperatura
          </div>
          {telemetry.sensors.length === 0 ? (
            <p className="text-xs text-zinc-400">
              Nenhum sensor térmico exposto pelo sistema operacional neste ambiente.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {telemetry.sensors.map((s, idx) => (
                <div key={idx} className="rounded-lg border border-[#1E2430] bg-[#0B0D10] p-3">
                  <div className="truncate text-[11px] font-medium text-zinc-400">{s.label}</div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="font-mono-tech text-xl font-bold text-white">
                      {s.temp_c.toFixed(1)}°C
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        s.status === 'Crítico'
                          ? 'bg-red-500/20 text-red-400'
                          : s.status === 'Atenção'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-[#B6F500]/15 text-[#B6F500]'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#1B202A]">
                    <div
                      className={`h-full ${
                        s.status === 'Crítico'
                          ? 'bg-red-500'
                          : s.status === 'Atenção'
                          ? 'bg-amber-400'
                          : 'bg-[#B6F500]'
                      }`}
                      style={{ width: `${Math.min(100, (s.temp_c / (s.max_c ?? 100)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Disks */}
        <div className="rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <div className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-white">
            <HardDrive className="h-4 w-4 text-[#B6F500]" />
            Unidades de Armazenamento
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {telemetry.disks.map((d, i) => (
              <div key={i} className="rounded-lg border border-[#1E2430] bg-[#0B0D10] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">
                    {d.mount_point} {d.name ? `(${d.name})` : ''}
                  </span>
                  <span className="font-mono-tech font-bold text-[#B6F500]">{d.used_percent}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#1B202A]">
                  <div
                    className="h-full bg-[#B6F500]"
                    style={{ width: `${Math.min(100, d.used_percent)}%` }}
                  />
                </div>
                <div className="font-mono-tech mt-1.5 text-[11px] text-zinc-500">
                  {d.free_gb} GB livres de {d.total_gb} GB
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
