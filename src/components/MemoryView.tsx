import { Lock, MemoryStick, XCircle, Zap } from 'lucide-react';
import { useState } from 'react';
import { api, formatMb } from '../api/bridge';
import type { MemoryOptimizeResult, MemoryOverview } from '../types';

interface Props {
  memory: MemoryOverview | null;
  onRefresh: () => Promise<void>;
}

export function MemoryView({ memory, onRefresh }: Props) {
  const [optimizing, setOptimizing] = useState(false);
  const [optResult, setOptResult] = useState<MemoryOptimizeResult | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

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

  const handleKill = async (pid: number) => {
    try {
      const msg = await api.killProcess(pid);
      setActionMsg(msg);
      await onRefresh();
    } catch (err) {
      setActionMsg(String(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">BOOST DE MEMÓRIA RAM</h2>
          <p className="text-xs text-zinc-400">
            Libere RAM ociosa antes de abrir jogos. Processos críticos do Windows são bloqueados por segurança.
          </p>
        </div>

        <button
          onClick={handleOptimize}
          disabled={optimizing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#B6F500] px-4 py-2 text-xs font-extrabold uppercase text-[#090B0E] transition hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
        >
          <Zap className="h-4 w-4" />
          {optimizing ? 'OTIMIZANDO...' : 'OTIMIZAR RAM AGORA'}
        </button>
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

      {/* RAM Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#202632] bg-[#11141A] p-4 md:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300">
              <MemoryStick className="h-4 w-4 text-[#B6F500]" />
              Memória Física (RAM)
            </div>
            <span className="font-mono-tech text-xl font-bold text-[#B6F500]">
              {memory ? `${memory.used_percent}%` : '—'}
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-sm bg-[#1B202A]">
            <div
              className="h-full bg-[#B6F500] transition-all duration-500"
              style={{ width: `${Math.min(100, memory?.used_percent ?? 0)}%` }}
            />
          </div>
          <div className="font-mono-tech mt-2.5 flex justify-between text-[11px] text-zinc-400">
            <span>EM USO: {memory ? formatMb(memory.used_mb) : '—'}</span>
            <span>DISPONÍVEL: {memory ? formatMb(memory.available_mb) : '—'}</span>
            <span>TOTAL: {memory ? formatMb(memory.total_mb) : '—'}</span>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-[#202632] bg-[#11141A] p-4">
          <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            MEMÓRIA LIVRE PARA JOGOS
          </span>
          <div className="font-mono-tech mt-1 text-2xl font-extrabold text-white">
            {memory ? formatMb(memory.available_mb) : '—'}
          </div>
          <div className="font-mono-tech mt-1 text-[11px] text-zinc-500">
            Arquivo de paginação: {memory ? formatMb(memory.swap_total_mb) : '—'}
          </div>
        </div>
      </div>

      {/* Compact Process Table */}
      <div className="overflow-hidden rounded-xl border border-[#202632] bg-[#11141A]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#202632] bg-[#0D1015] text-[10px] uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-4 py-2.5">Processo</th>
              <th className="px-3 py-2.5">PID</th>
              <th className="px-3 py-2.5">CPU</th>
              <th className="px-3 py-2.5 text-right">Consumo RAM</th>
              <th className="px-4 py-2.5 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1F29]">
            {(memory?.top_processes ?? []).map((p) => (
              <tr key={p.pid} className="hover:bg-[#161A22]">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{p.name}</span>
                    {p.is_critical && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#222834] bg-[#0B0D10] px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400">
                        <Lock className="h-2.5 w-2.5" /> Protegido
                      </span>
                    )}
                  </div>
                </td>
                <td className="font-mono-tech px-3 py-2.5 text-[11px] text-zinc-500">{p.pid}</td>
                <td className="font-mono-tech px-3 py-2.5 text-[11px] text-zinc-400">
                  {p.cpu_percent.toFixed(1)}%
                </td>
                <td className="font-mono-tech px-3 py-2.5 text-right font-bold text-[#B6F500]">
                  {p.memory_mb.toFixed(1)} MB
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    onClick={() => handleKill(p.pid)}
                    disabled={p.is_critical}
                    title={p.is_critical ? 'Processo crítico do sistema' : 'Encerrar processo'}
                    className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300 transition hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-25 cursor-pointer"
                  >
                    <XCircle className="h-3 w-3" />
                    Encerrar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
