import {
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  HardDrive,
  Monitor,
  RefreshCw,
  Search,
  SearchCheck,
  Volume2,
  Wifi,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { api } from '../api/bridge';
import type { DriverInfo, DriverUpdateResult, PendingUpdate } from '../types';

interface Props {
  drivers: DriverInfo[];
  onRefresh: () => Promise<void>;
}

type DriverFilter = 'essential' | 'DISPLAY' | 'MEDIA' | 'NET' | 'SCSIADAPTER' | 'all';

function getClassMeta(cls: string) {
  switch (cls) {
    case 'DISPLAY':
      return {
        label: 'Placa de Vídeo',
        badge: 'border-[#B6F500]/40 bg-[#B6F500]/10 text-[#B6F500]',
        icon: Monitor,
      };
    case 'MEDIA':
      return {
        label: 'Áudio',
        badge: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
        icon: Volume2,
      };
    case 'NET':
      return {
        label: 'Rede / Wi-Fi',
        badge: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
        icon: Wifi,
      };
    case 'SCSIADAPTER':
      return {
        label: 'Armazenamento',
        badge: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
        icon: HardDrive,
      };
    default:
      return {
        label: 'Sistema / Chipset',
        badge: 'border-zinc-700 bg-zinc-800/60 text-zinc-400',
        icon: Cpu,
      };
  }
}

export function DriversView({ drivers, onRefresh }: Props) {
  const [checking, setChecking] = useState(false);
  const [checkedOnce, setCheckedOnce] = useState(false);
  const [pendingUpdates, setPendingUpdates] = useState<PendingUpdate[]>([]);
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [installingAll, setInstallingAll] = useState(false);
  const [updateResult, setUpdateResult] = useState<DriverUpdateResult | null>(null);
  const [filter, setFilter] = useState<DriverFilter>('essential');
  const [search, setSearch] = useState('');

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
    setUpdateResult(null);
    try {
      const res = await api.installSingleUpdate(item.id, item.source);
      setUpdateResult(res);
      if (res.success) {
        setPendingUpdates((prev) => prev.filter((u) => u.id !== item.id));
        await onRefresh();
      }
    } finally {
      setInstallingId(null);
    }
  };

  const handleInstallAll = async () => {
    if (pendingUpdates.length === 0) return;
    setInstallingAll(true);
    setUpdateResult(null);
    try {
      const res = await api.installAllDriverUpdates();
      setUpdateResult(res);
      if (res.success) {
        setPendingUpdates([]);
        await onRefresh();
      }
    } finally {
      setInstallingAll(false);
    }
  };

  const essentialCount = useMemo(
    () => drivers.filter((d) => d.device_class !== 'SYSTEM').length,
    [drivers]
  );

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((d) => {
      if (filter === 'essential' && d.device_class === 'SYSTEM') return false;
      if (filter !== 'essential' && filter !== 'all' && d.device_class !== filter) return false;
      if (q) {
        return (
          d.device_name.toLowerCase().includes(q) ||
          d.provider.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [drivers, filter, search]);

  const filterTabs: { id: DriverFilter; label: string; count: number }[] = [
    { id: 'essential', label: 'Principais', count: essentialCount },
    { id: 'DISPLAY', label: 'Vídeo (GPU)', count: drivers.filter((d) => d.device_class === 'DISPLAY').length },
    { id: 'MEDIA', label: 'Áudio', count: drivers.filter((d) => d.device_class === 'MEDIA').length },
    { id: 'NET', label: 'Rede / Wi-Fi', count: drivers.filter((d) => d.device_class === 'NET').length },
    { id: 'SCSIADAPTER', label: 'Armazenamento', count: drivers.filter((d) => d.device_class === 'SCSIADAPTER').length },
    { id: 'all', label: 'Todos', count: drivers.length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">DRIVERS & ATUALIZAÇÕES</h2>
          <p className="text-xs text-zinc-400">
            Mostrando seus principais drivers de GPU, Áudio, Rede e Armazenamento. Verifica e instala atualizações silenciosamente em segundo plano.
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
            disabled={checking || installingAll}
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#202632] bg-[#141913] px-4 py-2.5">
            <div className="flex items-center gap-3">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-[#B6F500]">
                Drivers com Atualização Disponível ({pendingUpdates.length})
              </span>
              <span className="hidden text-[11px] text-zinc-400 sm:inline">
                • Instalação silenciosa em segundo plano
              </span>
            </div>

            {pendingUpdates.length > 0 && (
              <button
                onClick={handleInstallAll}
                disabled={installingAll || installingId !== null}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B6F500] px-3.5 py-1.5 text-[11px] font-extrabold uppercase text-[#090B0E] transition hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
              >
                <Download className={`h-3.5 w-3.5 ${installingAll ? 'animate-bounce' : ''}`} />
                {installingAll ? 'Atualizando Todos em 2º Plano...' : `Atualizar Todos (${pendingUpdates.length})`}
              </button>
            )}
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
                        disabled={installingId === u.id || installingAll}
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

      {/* Category Filter Bar & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[#B6F500]/60 bg-[#B6F500]/15 text-[#B6F500]'
                    : 'border-[#202632] bg-[#11141A] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`font-mono-tech text-[10px] ${active ? 'text-[#B6F500]' : 'text-zinc-500'}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar driver ou fabricante..."
            className="w-full rounded-lg border border-[#202632] bg-[#11141A] py-1.5 pl-8 pr-3 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#B6F500]/60"
          />
        </div>
      </div>

      {/* Installed Hardware Drivers Table */}
      <div className="overflow-hidden rounded-xl border border-[#202632] bg-[#11141A]">
        {filteredDrivers.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            Nenhum driver encontrado para este filtro.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#202632] bg-[#0D1015] text-[10px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-2.5">Dispositivo</th>
                <th className="px-3 py-2.5">Categoria</th>
                <th className="px-3 py-2.5">Fabricante</th>
                <th className="px-3 py-2.5">Versão & Data</th>
                <th className="px-4 py-2.5 text-right">Download / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1F29]">
              {filteredDrivers.map((d) => {
                const meta = getClassMeta(d.device_class);
                const Icon = meta.icon;
                return (
                  <tr key={d.id} className="hover:bg-[#161A22]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#232A36] bg-[#0D1015]">
                          <Icon className="h-3.5 w-3.5 text-zinc-300" />
                        </div>
                        <span className="font-semibold text-white">{d.device_name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-block rounded border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-zinc-400">{d.provider}</td>
                    <td className="px-3 py-3">
                      <div className="font-mono-tech text-[11px] text-zinc-200">{d.version}</div>
                      <div className="font-mono-tech text-[10px] text-zinc-500">{d.date}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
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
                        <span className="rounded bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
                          Atualizado
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
