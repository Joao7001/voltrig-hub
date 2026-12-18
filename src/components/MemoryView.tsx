import { Lock, Search, XCircle, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, formatMb } from '../api/bridge';
import type { MemoryOptimizeResult, MemoryOverview } from '../types';
import { CircularGauge, RollingAreaChart } from './Charts';

interface Props {
  memory: MemoryOverview | null;
  ramHistory: number[];
  onRefresh: () => Promise<void>;
}

interface GroupedProc {
  name: string;
  pids: number[];
  totalMemoryMb: number;
  totalCpu: number;
  isCritical: boolean;
  iconBase64?: string | null;
}

export function MemoryView({ memory, ramHistory, onRefresh }: Props) {
  const [optimizing, setOptimizing] = useState(false);
  const [optResult, setOptResult] = useState<MemoryOptimizeResult | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const handleOptimize = async () => {
    setOptimizing(true);
    try {
      const res = await api.optimizeMemory();
      setOptResult(res);
      await onRefresh();
    } finally {
      setOptimizing(false);
    }
  };

  const handleKillGroup = async (pids: number[]) => {
    let lastMsg = '';
    for (const pid of pids) {
      try {
        lastMsg = await api.killProcess(pid);
      } catch (err) {
        lastMsg = String(err);
      }
    }
    setActionMsg(lastMsg);
    await onRefresh();
  };

  const grouped = useMemo<GroupedProc[]>(() => {
    const map = new Map<string, GroupedProc>();
    for (const p of memory?.top_processes ?? []) {
      const key = p.name.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.pids.push(p.pid);
        existing.totalMemoryMb += p.memory_mb;
        existing.totalCpu += p.cpu_percent;
        existing.isCritical = existing.isCritical || p.is_critical;
        if (!existing.iconBase64 && p.icon_base64) {
          existing.iconBase64 = p.icon_base64;
        }
      } else {
        map.set(key, {
          name: p.name,
          pids: [p.pid],
          totalMemoryMb: p.memory_mb,
          totalCpu: p.cpu_percent,
          isCritical: p.is_critical,
          iconBase64: p.icon_base64,
        });
      }
    }
    let list = Array.from(map.values()).sort((a, b) => b.totalMemoryMb - a.totalMemoryMb);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((g) => g.name.toLowerCase().includes(q));
    }
    return list;
  }, [memory, query]);

  const maxProcMb = Math.max(1, grouped[0]?.totalMemoryMb ?? 1);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-white">RAM BOOST & OTIMIZAÇÃO DE MEMÓRIA</h2>
        <p className="text-xs text-zinc-400">
          Recupere memória RAM ociosa e gerencie processos agrupados com trava de segurança para o Windows.
        </p>
      </div>

      {optResult && (
        <div className="rounded-lg border border-[#B6F500]/40 bg-[#B6F500]/10 px-4 py-2.5 text-xs text-zinc-100">
          {optResult.message} (Antes: <span className="font-mono-tech">{formatMb(optResult.before_used_mb)}</span> → Agora:{' '}
          <span className="font-mono-tech text-[#B6F500]">{formatMb(optResult.after_used_mb)}</span>)
        </div>
      )}

      {actionMsg && (
        <div className="rounded-lg border border-[#222834] bg-[#161A22] px-4 py-2 text-xs text-zinc-200">
          {actionMsg}
        </div>
      )}

      {/* Top 3-Column Strip (ref_memory_v2) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Circular RAM Gauge */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#202632] bg-[#11141A] p-5 lg:col-span-3">
          <CircularGauge
            value={memory?.used_percent ?? 0}
            size={146}
            strokeWidth={11}
            label={memory ? `${Math.round(memory.used_percent)}%` : '—'}
            sublabel="RAM em Uso"
          />
          <div className="font-mono-tech mt-3 text-[11px] text-zinc-400">
            {memory ? `${formatMb(memory.used_mb)} / ${formatMb(memory.total_mb)}` : '—'}
          </div>
        </div>

        {/* Center: 60s Memory Usage History */}
        <div className="flex flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-5 lg:col-span-6">
          <div className="font-display text-xs font-bold uppercase tracking-wider text-zinc-300">
            HISTÓRICO DE USO DA RAM (60s)
          </div>
          <div className="my-2">
            <RollingAreaChart
              series={[{ data: ramHistory, color: '#B6F500', name: 'RAM' }]}
              max={100}
              height={125}
              unit="%"
            />
          </div>
        </div>

        {/* Right: BOOST RAM Card */}
        <div className="flex flex-col justify-between rounded-xl border border-[#202632] bg-[#11141A] p-5 lg:col-span-3">
          <button
            onClick={handleOptimize}
            disabled={optimizing}
            className="flex w-full flex-col items-center justify-center rounded-lg bg-[#B6F500] px-4 py-4 text-[#090B0E] shadow-[0_0_24px_rgba(182,245,0,0.2)] transition hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
          >
            <div className="flex items-center gap-2 font-display text-base font-extrabold">
              <Zap className="h-4 w-4 fill-current" />
              {optimizing ? 'OTIMIZANDO...' : 'BOOST RAM'}
            </div>
            <span className="mt-0.5 text-[10px] font-bold uppercase opacity-75">
              Liberar memória ociosa
            </span>
          </button>

          <div className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between rounded-md border border-[#1D232E] bg-[#0B0D10] px-3 py-2">
              <span className="text-zinc-400">Disponível:</span>
              <strong className="font-mono-tech text-[#B6F500]">
                {memory ? formatMb(memory.available_mb) : '—'}
              </strong>
            </div>
            <div className="flex justify-between rounded-md border border-[#1D232E] bg-[#0B0D10] px-3 py-2">
              <span className="text-zinc-400">Paginação:</span>
              <strong className="font-mono-tech text-zinc-200">
                {memory ? formatMb(memory.swap_total_mb) : '—'}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Grouped Process List with Memory Bars */}
      <div className="rounded-xl border border-[#202632] bg-[#11141A] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-display text-xs font-bold uppercase tracking-wider text-zinc-300">
            PROCESSOS ATIVOS & ALOCAÇÃO DE MEMÓRIA
          </span>
          <div className="relative w-60">
            <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar processo..."
              className="w-full rounded-md border border-[#222834] bg-[#0B0D10] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#B6F500] focus:outline-none"
            />
          </div>
        </div>

        <div className="divide-y divide-[#1A1F29]">
          {grouped.map((g) => {
            const pct = Math.max(3, (g.totalMemoryMb / maxProcMb) * 100);
            return (
              <div key={g.name} className="flex items-center justify-between gap-4 py-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {g.iconBase64 ? (
                    <img
                      src={g.iconBase64}
                      alt={g.name}
                      className="h-7 w-7 shrink-0 rounded border border-[#242B38] bg-[#0B0D10] object-contain p-0.5"
                    />
                  ) : (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#242B38] bg-[#0B0D10] font-display text-[10px] font-bold text-[#B6F500]">
                      {g.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white">
                      {g.name}{' '}
                      {g.pids.length > 1 && (
                        <span className="font-mono-tech text-[10px] text-zinc-500">
                          ({g.pids.length} processos)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="hidden w-64 items-center gap-3 md:flex">
                  <span className="font-mono-tech w-20 text-right text-xs font-bold text-white">
                    {g.totalMemoryMb.toFixed(0)} MB
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#1B202B]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#B6F500]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {g.isCritical ? (
                    <span className="inline-flex items-center gap-1 rounded border border-[#B6F500]/30 bg-[#B6F500]/10 px-2.5 py-1 text-[10px] font-bold uppercase text-[#B6F500]">
                      <Lock className="h-3 w-3" /> Protegido
                    </span>
                  ) : (
                    <button
                      onClick={() => handleKillGroup(g.pids)}
                      className="inline-flex items-center gap-1 rounded border border-[#2C3444] bg-[#161A22] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition hover:border-red-500 hover:bg-red-600 hover:text-white cursor-pointer"
                    >
                      <XCircle className="h-3 w-3" />
                      Encerrar
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
