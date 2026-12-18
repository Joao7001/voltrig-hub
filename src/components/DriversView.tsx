import { CheckCircle2, Download, ExternalLink, RefreshCw, SearchCheck } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/bridge';
import type { DriverInfo, DriverUpdateResult, PendingUpdate } from '../types';

interface Props {
  drivers: DriverInfo[];
  onRefresh: () => Promise<void>;
}

export function DriversView({ drivers, onRefresh }: Props) {
  const [checking, setChecking] = useState(false);
  const [checkedOnce, setCheckedOnce] = useState(false);
  const [pendingUpdates, setPendingUpdates] = useState<PendingUpdate[]>([]);
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [updateResult, setUpdateResult] = useState<DriverUpdateResult | null>(null);

  const handleCheckUpdates = async () => {
    setChecking(true);
    setUpdateResult(null);
    try {
      const list = await api.checkPendingUpdates();
      setPendingUpdates(list);
      setCheckedOnce(true);
    } finally {
      setChecking(false);
    }
  };

  const handleInstallOne = async (item: PendingUpdate) => {
    setInstallingId(item.id);
    try {
      const res = await api.installSingleUpdate(item.id, item.source);
      setUpdateResult(res);
      if (res.success && item.source !== 'Windows Driver') {
        setPendingUpdates((prev) => prev.filter((u) => u.id !== item.id));
      }
    } finally {
      setInstallingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">DRIVERS & ATUALIZAÇÕES</h2>
          <p className="text-xs text-zinc-400">
            Verifica silenciosamente apenas drivers desatualizados no Windows Update (nunca mexe nos seus aplicativos).
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262E3C] bg-[#161A22] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-zinc-500 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Recarregar
          </button>
          <button
            onClick={handleCheckUpdates}
            disabled={checking}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B6F500] px-4 py-1.5 text-xs font-extrabold uppercase text-[#090B0E] hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
          >
            <SearchCheck className="h-4 w-4" />
            {checking ? 'Verificando Drivers...' : 'Verificar Drivers Desatualizados'}
          </button>
        </div>
      </div>

      {updateResult && (
        <div className="rounded-lg border border-[#B6F500]/40 bg-[#B6F500]/10 p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#B6F500]">
            <CheckCircle2 className="h-4 w-4" />
            {updateResult.method}
          </div>
          {updateResult.output && (
            <pre className="font-mono-tech mt-1.5 whitespace-pre-wrap text-[11px] text-zinc-300">
              {updateResult.output}
            </pre>
          )}
        </div>
      )}

      {/* Pending Driver Updates Table */}
      {checkedOnce && (
        <div className="overflow-hidden rounded-xl border border-[#B6F500]/35 bg-[#11141A]">
          <div className="flex items-center justify-between border-b border-[#202632] bg-[#141913] px-4 py-2.5">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#B6F500]">
              Drivers com Atualização Disponível ({pendingUpdates.length})
            </span>
            <span className="text-[11px] text-zinc-400">
              Somente drivers oficiais do Windows Update
            </span>
          </div>

          {pendingUpdates.length === 0 ? (
            <div className="p-5 text-center text-xs text-zinc-400">
              Todos os drivers estão atualizados segundo o Windows Update. Você também pode conferir os sites oficiais abaixo (NVIDIA, AMD, Intel, Realtek).
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#202632] bg-[#0D1015] text-[10px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-2">Nome</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Versão Atual</th>
                  <th className="px-3 py-2">Disponível</th>
                  <th className="px-4 py-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1F29]">
                {pendingUpdates.map((u) => (
                  <tr key={u.id} className="hover:bg-[#161A22]">
                    <td className="px-4 py-2.5 font-semibold text-white">{u.name}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded border border-[#222834] bg-[#0B0D10] px-2 py-0.5 text-[10px] font-bold uppercase text-[#B6F500]">
                        {u.category}
                      </span>
                    </td>
                    <td className="font-mono-tech px-3 py-2.5 text-[11px] text-zinc-400">
                      {u.current_version}
                    </td>
                    <td className="font-mono-tech px-3 py-2.5 text-[11px] font-bold text-[#B6F500]">
                      {u.available_version}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => handleInstallOne(u)}
                        disabled={installingId === u.id}
                        className="inline-flex items-center gap-1.5 rounded bg-[#B6F500] px-3 py-1 text-[11px] font-extrabold uppercase text-[#090B0E] hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        {installingId === u.id ? 'Atualizando...' : 'Atualizar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Official Vendor Quick Links */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { name: 'NVIDIA GeForce', sub: 'Placas de Vídeo RTX/GTX', url: 'https://www.nvidia.com/Download/index.aspx' },
          { name: 'AMD Radeon / Ryzen', sub: 'GPU & Chipset', url: 'https://www.amd.com/en/support' },
          { name: 'Intel Driver Support', sub: 'Wi-Fi, LAN & Chipset', url: 'https://www.intel.com/content/www/us/en/support/detect.html' },
          { name: 'Realtek Audio/LAN', sub: 'Áudio HD & Rede', url: 'https://www.realtek.com/en/downloads' },
        ].map((v) => (
          <a
            key={v.name}
            href={v.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-[#202632] bg-[#11141A] px-4 py-3 transition hover:border-[#B6F500]/50"
          >
            <div>
              <div className="text-xs font-bold text-white">{v.name}</div>
              <div className="text-[10px] text-zinc-500">{v.sub}</div>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-[#B6F500]" />
          </a>
        ))}
      </div>

      {/* Installed Hardware Drivers Table */}
      <div className="overflow-hidden rounded-xl border border-[#202632] bg-[#11141A]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#202632] bg-[#0D1015] text-[10px] uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-4 py-2.5">Dispositivo</th>
              <th className="px-3 py-2.5">Classe</th>
              <th className="px-3 py-2.5">Fabricante</th>
              <th className="px-3 py-2.5">Versão</th>
              <th className="px-3 py-2.5">Data</th>
              <th className="px-4 py-2.5 text-right">Download Oficial</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1F29]">
            {drivers.map((d) => (
              <tr key={d.id} className="hover:bg-[#161A22]">
                <td className="px-4 py-2.5 font-semibold text-white">{d.device_name}</td>
                <td className="px-3 py-2.5">
                  <span className="rounded border border-[#222834] bg-[#0B0D10] px-2 py-0.5 text-[10px] font-bold uppercase text-[#B6F500]">
                    {d.device_class}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-zinc-400">{d.provider}</td>
                <td className="font-mono-tech px-3 py-2.5 text-[11px] text-zinc-200">{d.version}</td>
                <td className="font-mono-tech px-3 py-2.5 text-[11px] text-zinc-400">{d.date}</td>
                <td className="px-4 py-2.5 text-right">
                  {d.official_url ? (
                    <a
                      href={d.official_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-[#2A3241] bg-[#161A22] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-[#B6F500]/50 hover:text-[#B6F500]"
                    >
                      Site Oficial
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {d.status}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
