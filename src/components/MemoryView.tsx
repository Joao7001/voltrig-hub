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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">BOOST DE MEMÓRIA RAM</h2>
          <p className="text-sm text-zinc-400">
            Libere RAM ociosa antes de abrir jogos. Processos essenciais do sistema são protegidos por trava de segurança.
          </p>
        </div>

        <button
          onClick={handleOptimize}
          disabled={optimizing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#B6F500] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0B0D10] transition hover:bg-[#c8ff26] disabled:opacity-50 cursor-pointer"
        >
          <Zap className="h-4 w-4" />
          {optimizing ? 'OTIMIZANDO...' : 'OTIMIZAR RAM AGORA'}
        </button>
      </div>

      {optResult && (
        <div className="rounded-lg border border-[#B6F500]/40 bg-[#B6F500]/10 p-4 text-sm text-zinc-100">
          {optResult.message} (Antes: <span className="font-mono-tech">{formatMb(optResult.before_used_mb)}</span> → Agora:{' '}
          <span className="font-mono-tech text-[#B6F500]">{formatMb(optResult.after_used_mb)}</span>)
        </div>
      )}

      {actionMsg && (
        <div className="rounded-lg border border-[#222834] bg-[#161A22] p-3 text-sm text-zinc-200">
          {actionMsg}
        </div>
      )}

      {/* RAM Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#222834] bg-[#11141A] p-5 md:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <MemoryStick className="h-4 w-4 text-[#B6F500]" />
              Uso Atual de Memória Física
            </div>
            <span className="font-mono-tech text-2xl font-bold text-[#B6F500]">
              {memory ? `${memory.used_percent}%` : '—'}
            </span>
          </div>
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-sm bg-[#1B202A]">
            <div
              className="h-full bg-[#B6F500] transition-all duration-500"
              style={{ width: `${Math.min(100, memory?.used_percent ?? 0)}%` }}
            />
          </div>
          <div className="font-mono-tech mt-3 flex justify-between text-xs text-zinc-400">
            <span>EM USO: {memory ? formatMb(memory.used_mb) : '—'}</span>
            <span>LIVRE: {memory ? formatMb(memory.available_mb) : '—'}</span>
            <span>TOTAL: {memory ? formatMb(memory.total_mb) : '—'}</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#222834] bg-[#11141A] p-5">
          <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
            SWAP / PAGINAÇÃO
          </span>
          <div className="font-mono-tech mt-2 text-2xl font-bold text-white">
            {memory ? formatMb(memory.swap_used_mb) : '—'}
          </div>
          <p className="font-mono-tech mt-1 text-xs text-zinc-500">
            de {memory ? formatMb(memory.swap_total_mb) : '—'} em disco
          </p>
        </div>
      </div>

      {/* Top Processes */}
      <div className="overflow-hidden rounded-xl border border-[#222834] bg-[#11141A]">
        <div className="border-b border-[#222834] px-5 py-3.5 font-display text-sm font-bold uppercase tracking-wider text-white">
          Processos que mais consomem RAM
        </div>
        <div className="divide-y divide-[#1D222D]">
          {(memory?.top_processes ?? []).map((p) => (
            <div key={p.pid} className="flex items-center justify-between px-5 py-3.5 hover:bg-[#161A22]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{p.name}</span>
                  <span className="font-mono-tech text-xs text-zinc-500">PID {p.pid}</span>
                  {p.is_critical && (
                    <span className="inline-flex items-center gap-1 rounded border border-[#222834] bg-[#0B0D10] px-2 py-0.5 text-[10px] font-semibold text-zinc-400">
                      <Lock className="h-3 w-3" /> Protegido
                    </span>
                  )}
                </div>
                <div className="font-mono-tech text-xs text-zinc-500">CPU: {p.cpu_percent.toFixed(1)}%</div>
              </div>

              <div className="flex items-center gap-4">
                <span className="font-mono-tech text-sm font-bold text-[#B6F500]">
                  {p.memory_mb.toFixed(1)} MB
                </span>
                <button
                  onClick={() => handleKill(p.pid)}
                  disabled={p.is_critical}
                  title={p.is_critical ? 'Processo crítico do sistema' : 'Encerrar processo'}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-300 transition hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-25 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Encerrar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
