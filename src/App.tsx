import { relaunch } from '@tauri-apps/plugin-process';
import { check } from '@tauri-apps/plugin-updater';
import {
  Download,
  Flame,
  Gamepad2,
  HardDrive,
  LayoutGrid,
  MemoryStick,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import voltRigLogo from './assets/voltrig-logo.jpg';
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

  const [junk, setJunk] = useState<JunkCategory[]>([]);
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [drivers, setDrivers] = useState<DriverInfo[]>([]);
  const [memory, setMemory] = useState<MemoryOverview | null>(null);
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

  const refreshTelemetry = useCallback(async () => {
    const t = await api.getHardwareTelemetry();
    setTelemetry(t);
    setRamHistory((prev) => [...prev.slice(-19), t.ram_used_percent]);
  }, []);

  useEffect(() => {
    refreshTelemetry();
    refreshJunk();
    refreshApps();
    refreshDrivers();
    checkForUpdates(false);
  }, [refreshTelemetry, refreshJunk, refreshApps, refreshDrivers, checkForUpdates]);

  useEffect(() => {
    if (activeTab === 'memory') {
      refreshMemory();
    }
    const timer = setInterval(() => {
      refreshTelemetry();
      if (activeTab === 'memory') {
        refreshMemory();
      }
    }, 2000);

    return () => clearInterval(timer);
  }, [activeTab, refreshTelemetry, refreshMemory]);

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
    { id: 'apps', label: 'Jogos & Apps', icon: Gamepad2 },
    { id: 'drivers', label: 'Drivers', icon: HardDrive },
    { id: 'memory', label: 'RAM', icon: MemoryStick },
    { id: 'thermals', label: 'Sensores', icon: Flame },
  ];

  const games = apps.filter((a) => a.category === 'Game');
  const appsCount = apps.filter((a) => a.category !== 'Game').length;
  const maxTemp = telemetry?.sensors.reduce((m, s) => Math.max(m, s.temp_c), 0) ?? 0;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B0D10] text-zinc-200 select-none">
      {/* V2 Steam/Xbox Style Top Navigation Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#202632] bg-[#0F1218] px-4">
        {/* Left: VoltRig Brand */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-32 overflow-hidden rounded border border-[#202632] bg-[#0B0D10]">
            <img
              src={voltRigLogo}
              alt="VoltRig"
              draggable={false}
              className="h-full w-full object-cover object-center"
            />
          </div>
          <span
            title="100% Local e Seguro"
            className="hidden items-center gap-1 rounded border border-[#B6F500]/25 bg-[#B6F500]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#B6F500] xl:inline-flex"
          >
            <ShieldCheck className="h-3 w-3" />
            Local
          </span>
        </div>

        {/* Center: Horizontal Tabs */}
        <nav className="flex h-full items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex h-full items-center gap-2 border-b-2 px-3.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[#B6F500] bg-[#161B24] text-white'
                    : 'border-transparent text-zinc-400 hover:bg-[#141820] hover:text-zinc-100'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#B6F500]' : 'text-zinc-500'}`} />
                <span className="font-display tracking-wide">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Live Hardware Strip & Updates */}
        <div className="flex items-center gap-3">
          <div className="font-mono-tech hidden items-center gap-3 rounded-md border border-[#202632] bg-[#0B0D10] px-3 py-1.5 text-[11px] lg:flex">
            <span className="text-zinc-400">
              CPU <strong className="text-white">{telemetry ? `${telemetry.cpu_usage_percent}%` : '—'}</strong>
            </span>
            <span className="text-zinc-700">|</span>
            <span className="text-zinc-400">
              GPU{' '}
              <strong className="text-white">
                {telemetry?.gpu?.usage_percent != null ? `${telemetry.gpu.usage_percent}%` : 'N/D'}
              </strong>
            </span>
            <span className="text-zinc-700">|</span>
            <span className="text-zinc-400">
              RAM <strong className="text-white">{telemetry ? `${telemetry.ram_used_percent}%` : '—'}</strong>
            </span>
            <span className="text-zinc-700">|</span>
            <strong className={maxTemp >= 82 ? 'text-red-400' : maxTemp >= 70 ? 'text-amber-400' : 'text-[#B6F500]'}>
              {maxTemp > 0 ? `${maxTemp.toFixed(1)}°C` : '—'}
            </strong>
          </div>

          <button
            onClick={() => checkForUpdates(true)}
            disabled={checkingUpdate}
            title="Verificar atualizações do VoltRig"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#232A36] bg-[#141820] px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 transition hover:border-[#B6F500]/50 hover:text-[#B6F500] cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${checkingUpdate ? 'animate-spin' : ''}`} />
            <span className="font-mono-tech">v0.1.2</span>
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto p-5">
        <div className="space-y-4">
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
            <MemoryView memory={memory} onRefresh={refreshMemory} />
          )}
          {activeTab === 'thermals' && (
            <ThermalView telemetry={telemetry} />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
