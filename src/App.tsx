import { getCurrentWindow } from '@tauri-apps/api/window';
import { relaunch } from '@tauri-apps/plugin-process';
import { check } from '@tauri-apps/plugin-updater';
import {
  Download,
  Flame,
  Gamepad2,
  HardDrive,
  LayoutGrid,
  MemoryStick,
  Minus,
  RefreshCw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, isTauriRuntime } from './api/bridge';
import { AppsView } from './components/AppsView';
import { CleanerView } from './components/CleanerView';
import { DashboardView } from './components/DashboardView';
import { DriversView } from './components/DriversView';
import { MemoryView } from './components/MemoryView';
import { ThermalView } from './components/ThermalView';
import type {
  DriverInfo,
  HardwareTelemetry,
  HubTab,
  InstalledApp,
  JunkCategory,
  MemoryOverview,
} from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<HubTab>('dashboard');
  const [telemetry, setTelemetry] = useState<HardwareTelemetry | null>(null);
  const [ramHistory, setRamHistory] = useState<number[]>([]);
  const [cpuHistory, setCpuHistory] = useState<number[]>([]);
  const [tempHistory, setTempHistory] = useState<number[]>([]);
  const [gpuTempHistory, setGpuTempHistory] = useState<number[]>([]);

  const [junk, setJunk] = useState<JunkCategory[]>([]);
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [drivers, setDrivers] = useState<DriverInfo[]>([]);
  const [memory, setMemory] = useState<MemoryOverview | null>(null);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [optimizingRam, setOptimizingRam] = useState(false);

  const [availableUpdate, setAvailableUpdate] = useState<Awaited<ReturnType<typeof check>> | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const checkForUpdates = useCallback(async (manual = false) => {
    if (!isTauriRuntime()) {
      if (manual) setUpdateStatus('Auto-update ativo apenas no app desktop instalado.');
      return;
    }
    setCheckingUpdate(true);
    try {
      const update = await check();
      if (update) {
        setAvailableUpdate(update);
        setUpdateStatus(null);
      } else if (manual) {
        setUpdateStatus('VoltRig já está na versão mais recente.');
      }
    } catch {
      if (manual) setUpdateStatus('Não foi possível verificar atualizações agora.');
    } finally {
      setCheckingUpdate(false);
    }
  }, []);

  const installUpdate = async () => {
    if (!availableUpdate) return;
    setUpdateStatus('Baixando e instalando atualização...');
    try {
      await availableUpdate.downloadAndInstall();
      await relaunch();
    } catch (err) {
      setUpdateStatus(`Falha ao atualizar: ${String(err)}`);
    }
  };

  const refreshJunk = useCallback(async () => {
    setJunk(await api.scanJunk());
  }, []);

  const refreshApps = useCallback(async () => {
    setApps(await api.listInstalledApps());
  }, []);

  const refreshDrivers = useCallback(async () => {
    setDrivers(await api.listDrivers());
  }, []);

  const refreshMemory = useCallback(async () => {
    setMemory(await api.getMemoryOverview());
  }, []);

  const refreshPing = useCallback(async () => {
    setPingMs(await api.getNetworkPing());
  }, []);

  const refreshTelemetry = useCallback(async () => {
    const t = await api.getHardwareTelemetry();
    setTelemetry(t);
    const cT = t.cpu_temp_c ?? 0;
    const gT = t.gpu?.temp_c ?? 0;
    setRamHistory((prev) => [...prev.slice(-29), t.ram_used_percent]);
    setCpuHistory((prev) => [...prev.slice(-29), t.cpu_usage_percent]);
    setTempHistory((prev) => [...prev.slice(-29), cT]);
    setGpuTempHistory((prev) => [...prev.slice(-29), gT]);
  }, []);

  useEffect(() => {
    refreshTelemetry();
    refreshPing();
    refreshJunk();
    refreshApps();
    refreshDrivers();
    checkForUpdates(false);
  }, [refreshTelemetry, refreshPing, refreshJunk, refreshApps, refreshDrivers, checkForUpdates]);

  useEffect(() => {
    if (activeTab === 'memory') {
      refreshMemory();
    }
    const timer = setInterval(() => {
      refreshTelemetry();
      refreshPing();
      if (activeTab === 'memory') {
        refreshMemory();
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [activeTab, refreshTelemetry, refreshPing, refreshMemory]);

  const handleQuickOptimizeRam = async () => {
    setOptimizingRam(true);
    try {
      await api.optimizeMemory();
      await refreshTelemetry();
      if (activeTab === 'memory') {
        await refreshMemory();
      }
    } finally {
      setOptimizingRam(false);
    }
  };

  const navItems: { id: HubTab; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'dashboard', label: 'Visão Geral', icon: LayoutGrid },
    { id: 'cleaner', label: 'Limpeza', icon: Trash2 },
    { id: 'apps', label: 'Desinstalar Apps', icon: Gamepad2 },
    { id: 'drivers', label: 'Drivers', icon: HardDrive },
    { id: 'memory', label: 'RAM', icon: MemoryStick },
    { id: 'thermals', label: 'Sensores', icon: Flame },
  ];

  const games = apps.filter((a) => a.category === 'Game');
  const appsCount = apps.filter((a) => a.category !== 'Game').length;
  const maxTemp = telemetry?.sensors.reduce((m, s) => Math.max(m, s.temp_c), 0) ?? 0;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden border border-[#1E242E] bg-[#0A0C0F] text-zinc-200 select-none">
      {/* Integrated Frameless Titlebar + Top Hardware Strip */}
      <div
        data-tauri-drag-region
        className="flex h-8 shrink-0 items-center justify-between border-b border-[#191E27] bg-[#07090C] pl-4 text-[11px]"
      >
        <div data-tauri-drag-region className="flex items-center gap-2 whitespace-nowrap">
          <span className="h-1.5 w-1.5 rounded-full bg-[#B6F500]" />
          <span data-tauri-drag-region className="font-mono-tech text-zinc-500">
            VOLTRIG GAMING HUB • 100% LOCAL
          </span>
        </div>

        <div className="flex h-full items-center gap-4">
          <div
            data-tauri-drag-region
            className="font-mono-tech flex items-center gap-3 text-zinc-400 whitespace-nowrap"
          >
            <span data-tauri-drag-region>
              CPU: <strong className="text-white">{telemetry ? `${telemetry.cpu_usage_percent}%` : '—'}</strong>
              {telemetry ? ` | ${(telemetry.cpu_freq_mhz / 1000).toFixed(1)} GHz` : ''}
            </span>
            <span className="text-zinc-700">|</span>
            <span data-tauri-drag-region>
              GPU:{' '}
              <strong className="text-white">
                {telemetry?.gpu?.usage_percent != null ? `${telemetry.gpu.usage_percent}%` : 'N/D'}
              </strong>
            </span>
            <span className="text-zinc-700">|</span>
            <span data-tauri-drag-region>
              RAM:{' '}
              <strong className="text-white">
                {telemetry ? `${telemetry.ram_used_gb} / ${telemetry.ram_total_gb} GB (${telemetry.ram_used_percent}%)` : '—'}
              </strong>
            </span>
            <span className="text-zinc-700">|</span>
            <span data-tauri-drag-region>
              PING:{' '}
              <strong className={pingMs != null && pingMs > 100 ? 'text-amber-400' : 'text-[#B6F500]'}>
                {pingMs != null ? `${pingMs} ms` : '—'}
              </strong>
            </span>
            <span className="text-zinc-700">|</span>
            <strong
              data-tauri-drag-region
              className={maxTemp >= 82 ? 'text-red-400' : maxTemp >= 70 ? 'text-amber-400' : 'text-[#B6F500]'}
            >
              {maxTemp > 0 ? `${maxTemp.toFixed(1)}°C` : '—'}
            </strong>
          </div>

          {/* Custom Window Controls */}
          <div className="flex h-full items-center border-l border-[#191E27]">
            <button
              type="button"
              onClick={() => isTauriRuntime() && getCurrentWindow().minimize()}
              title="Minimizar"
              className="flex h-full w-10 items-center justify-center text-zinc-400 transition hover:bg-[#191E27] hover:text-white cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => isTauriRuntime() && getCurrentWindow().toggleMaximize()}
              title="Maximizar / Restaurar"
              className="flex h-full w-10 items-center justify-center text-zinc-400 transition hover:bg-[#191E27] hover:text-white cursor-pointer"
            >
              <Square className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => isTauriRuntime() && getCurrentWindow().close()}
              title="Fechar"
              className="flex h-full w-10 items-center justify-center text-zinc-400 transition hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Top Navigation Bar (Single Line, Centered Tabs) */}
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-[#1E242E] bg-[#0F1218] px-5">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="group flex items-center gap-2.5 shrink-0 cursor-pointer focus:outline-none"
          title="VoltRig — Início"
        >
          <svg
            viewBox="0 0 64 40"
            className="h-7 w-auto drop-shadow-[0_0_8px_rgba(182,245,0,0.22)] transition-transform group-hover:scale-105"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* V */}
            <path
              d="M4 6H11.5L19.5 27.5L23.5 17H30L22.5 35H15.5L4 6Z"
              fill="#F4F4F5"
            />
            {/* R */}
            <path
              d="M36 6H50.5C56.2 6 60 9.4 60 14.5C60 18.4 57.7 21.4 54 22.6L60.5 35H52.5L46.8 23.5H42.5V35H36V6ZM42.5 11.5V18.2H49.5C52.1 18.2 53.6 16.9 53.6 14.8C53.6 12.7 52.1 11.5 49.5 11.5H42.5Z"
              fill="#F4F4F5"
            />
            {/* Volt Bolt */}
            <path
              d="M33.5 2L22.5 20.5H30L25.5 38L39.5 17H31.5L33.5 2Z"
              fill="#B6F500"
            />
          </svg>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-lg font-extrabold tracking-[0.14em] text-white transition-colors group-hover:text-[#B6F500]">
              VOLTRIG
            </span>
          </div>
        </button>

        <nav className="flex h-full items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex h-full shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[#B6F500] bg-[#161B24] text-white'
                    : 'border-transparent text-zinc-400 hover:bg-[#141820] hover:text-zinc-100'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#B6F500]' : 'text-zinc-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => checkForUpdates(true)}
          disabled={checkingUpdate}
          title="Verificar atualizações do VoltRig"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#232A36] bg-[#141820] px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 transition hover:border-[#B6F500]/50 hover:text-[#B6F500] cursor-pointer"
        >
          <RefreshCw className={`h-3 w-3 ${checkingUpdate ? 'animate-spin' : ''}`} />
          <span className="font-mono-tech">v0.2.6</span>
        </button>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex flex-1 flex-col overflow-y-auto px-6 py-5">
        <div className="flex w-full flex-1 flex-col space-y-5">
          {availableUpdate && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#B6F500]/50 bg-[#B6F500]/10 px-4 py-2.5">
              <div className="text-sm text-white">
                Nova versão disponível: <strong className="font-mono-tech text-[#B6F500]">v{availableUpdate.version}</strong>
              </div>
              <button
                onClick={installUpdate}
                className="inline-flex items-center gap-2 rounded-md bg-[#B6F500] px-3.5 py-1.5 text-xs font-bold uppercase text-[#0B0D10] hover:bg-[#c8ff26] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Atualizar e Reiniciar
              </button>
            </div>
          )}

          {updateStatus && (
            <div className="rounded-md border border-[#202632] bg-[#11141A] px-4 py-2 text-xs text-zinc-300">
              {updateStatus}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              telemetry={telemetry}
              ramHistory={ramHistory}
              cpuHistory={cpuHistory}
              pingMs={pingMs}
              junk={junk}
              games={games}
              appsCount={appsCount}
              driversCount={drivers.length}
              onNavigate={setActiveTab}
              onQuickOptimizeRam={handleQuickOptimizeRam}
              optimizingRam={optimizingRam}
            />
          )}
          {activeTab === 'cleaner' && (
            <CleanerView categories={junk} onRefresh={refreshJunk} />
          )}
          {activeTab === 'apps' && (
            <AppsView apps={apps} onRefresh={refreshApps} />
          )}
          {activeTab === 'drivers' && (
            <DriversView drivers={drivers} onRefresh={refreshDrivers} />
          )}
          {activeTab === 'memory' && (
            <MemoryView memory={memory} ramHistory={ramHistory} onRefresh={refreshMemory} />
          )}
          {activeTab === 'thermals' && (
            <ThermalView
              telemetry={telemetry}
              cpuHistory={cpuHistory}
              tempHistory={tempHistory}
              gpuTempHistory={gpuTempHistory}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
