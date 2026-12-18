import { CheckCircle2, ExternalLink, HardDrive, RefreshCw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/bridge';
import type { DriverInfo, DriverUpdateResult } from '../types';

interface Props {
  drivers: DriverInfo[];
  onRefresh: () => Promise<void>;
}

export function DriversView({ drivers, onRefresh }: Props) {
  const [updating, setUpdating] = useState(false);
  const [updateResult, setUpdateResult] = useState<DriverUpdateResult | null>(null);

  const handleSystemUpdate = async () => {
    setUpdating(true);
    try {
      const res = await api.triggerDriverUpdate();
      setUpdateResult(res);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">DRIVERS & ATUALIZAÇÕES OFICIAIS</h2>
          <p className="text-sm text-zinc-400">
            100% gratuito e seguro: aciona Windows Update / Winget e direciona para os sites oficiais dos fabricantes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2A3241] bg-[#161A22] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-zinc-500 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar Lista
          </button>
          <button
            onClick={handleSystemUpdate}
            disabled={updating}
            className="inline-flex items-center gap-2 rounded-lg bg-[#B6F500] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0B0D10] hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            {updating ? 'Verificando...' : 'Buscar Updates Oficiais'}
          </button>
        </div>
      </div>

      {updateResult && (
        <div className="rounded-xl border border-[#B6F500]/40 bg-[#B6F500]/10 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#B6F500]">
            <CheckCircle2 className="h-4 w-4" />
            {updateResult.method}
          </div>
          <pre className="font-mono-tech mt-2 whitespace-pre-wrap text-xs text-zinc-300">
            {updateResult.output}
          </pre>
        </div>
      )}

      {/* Official Vendor Links */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { name: 'NVIDIA GeForce', url: 'https://www.nvidia.com/Download/index.aspx' },
          { name: 'AMD Radeon / Ryzen', url: 'https://www.amd.com/en/support' },
          { name: 'Intel Driver Support', url: 'https://www.intel.com/content/www/us/en/support/detect.html' },
          { name: 'Realtek Audio/LAN', url: 'https://www.realtek.com/en/downloads' },
        ].map((v) => (
          <a
            key={v.name}
            href={v.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-[#222834] bg-[#11141A] px-4 py-3 text-xs font-semibold text-zinc-200 transition hover:border-[#B6F500]/50 hover:text-[#B6F500]"
          >
            <span>{v.name}</span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
          </a>
        ))}
      </div>

      {/* Drivers List */}
      <div className="overflow-hidden rounded-xl border border-[#222834] bg-[#11141A]">
        <div className="divide-y divide-[#1D222D]">
          {drivers.map((d) => (
            <div
              key={d.id}
              className="flex flex-col gap-3 p-4 transition hover:bg-[#161A22] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-lg border border-[#222834] bg-[#0B0D10] p-2.5 text-[#B6F500]">
                  <HardDrive className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-white">{d.device_name}</h3>
                    <span className="rounded border border-[#222834] bg-[#0B0D10] px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-400">
                      {d.device_class}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {d.provider} • Versão: <span className="font-mono-tech text-zinc-200">{d.version}</span> • {d.date}
                  </p>
                  {d.hardware_id && (
                    <p className="font-mono-tech mt-0.5 text-[11px] text-zinc-500">{d.hardware_id}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  {d.status}
                </span>
                {d.official_url && (
                  <a
                    href={d.official_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3241] bg-[#161A22] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#B6F500]/50 hover:text-[#B6F500]"
                  >
                    Site Oficial
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
