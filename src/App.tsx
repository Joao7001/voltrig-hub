import { relaunch } from '@tauri-apps/plugin-process';
import { check } from '@tauri-apps/plugin-updater';
import {
  Download,
  Flame,
  Gamepad2,
  HardDrive,
  LayoutDashboard,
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
  const [junk, setJunk] = useState<JunkCategory[]>([]);
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [drivers, setDrivers] = useState<DriverInfo[]>([]);
  const [memory, setMemory] = useState<MemoryOverview | null>(null);
  const [optimizingRam, setOptimizingRam] = useState(false);

  // Auto-updater state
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
    setTelemetry(await api.getHardwareTelemetry());
  }, []);

  useEffect(() => {
    refreshJunk();
    refreshApps();
    refreshDrivers();
    refreshMemory();
    refreshTelemetry();
    checkForUpdates(false);

    const timer = setInterval(() => {
      refreshTelemetry();
      refreshMemory();
    }, 2500);

    return () => clearInterval(timer);
  }, [refreshJunk, refreshApps, refreshDrivers, refreshMemory, refreshTelemetry, checkForUpdates]);

  const handleQuickOptimizeRam = async () => {
    setOptimizingRam(true);
    try {
      await api.optimizeMemory();
      await refreshMemory();
      await refreshTelemetry();
    } finally {
      setOptimizingRam(false);
    }
  };

  const navItems: { id: HubTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Central Gamer', icon: LayoutDashboard },
    { id: 'cleaner', label: 'Limpeza & Espaço', icon: Trash2 },
    { id: 'apps', label: 'Jogos & Apps', icon: Gamepad2 },
    { id: 'drivers', label: 'Drivers & GPU', icon: HardDrive },
    { id: 'memory', label: 'Boost de RAM', icon: MemoryStick },
    { id: 'thermals', label: 'Sensores & Temp', icon: Flame },
  ];

  const gamesCount = apps.filter((a) => a.category === 'Game').length;
  const appsCount = apps.filter((a) => a.category !== 'Game').length;
  const maxTemp = telemetry?.sensors.reduce((m, s) => Math.max(m, s.temp_c), 0) ?? 0;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0B0D10] text-zinc-200">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-[#222834] bg-[#0F1217]">
        {/* Brand Header */}
        <div className="border-b border-[#222834] px-4 py-4">
          <div className="overflow-hidden rounded-lg border border-[#222834] bg-[#0B0D10]">
            <img
              src={voltRigLogo}
              alt="VoltRig"
              className="h-14 w-full object-cover object-center"
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between px-1">
            <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              {isTauriRuntime() ? 'DESKTOP NATIVO' : 'MODO PREVIEW'}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#B6F500]">
              <ShieldCheck className="h-3 w-3" />
              100% LOCAL
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'border-l-2 border-[#B6F500] bg-[#181D26] text-white'
                    : 'border-l-2 border-transparent text-zinc-400 hover:bg-[#151921] hover:text-zinc-100'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#B6F500]' : 'text-zinc-500'}`} />
                <span className="font-display tracking-wide">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Hardware Live Strip */}
        <div className="mx-3 mb-2 rounded-lg border border-[#222834] bg-[#0B0D10] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              Telemetria ao Vivo
            </span>
            <span className="h-2 w-2 rounded-full bg-[#B6F500]" />
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">CPU</span>
              <span className="font-mono-tech font-bold text-white">
                {telemetry ? `${telemetry.cpu_usage_percent}%` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">RAM</span>
              <span className="font-mono-tech font-bold text-white">
                {telemetry ? `${telemetry.ram_used_percent}%` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">GPU</span>
              <span className="font-mono-tech font-bold text-white">
                {telemetry?.gpu?.usage_percent != null ? `${telemetry.gpu.usage_percent}%` : 'N/D'}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#1D222D] pt-2">
              <span className="text-zinc-400">Temp. Máx</span>
              <span
                className={`font-mono-tech font-bold ${
                  maxTemp >= 82 ? 'text-red-400' : maxTemp >= 70 ? 'text-amber-400' : 'text-[#B6F500]'
                }`}
              >
                {maxTemp > 0 ? `${maxTemp.toFixed(1)} °C` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Version & Manual Update Check */}
        <div className="border-t border-[#222834] px-4 py-2.5">
          <button
            onClick={() => checkForUpdates(true)}
            disabled={checkingUpdate}
            className="flex w-full items-center justify-between text-[11px] text-zinc-500 transition hover:text-[#B6F500] cursor-pointer"
          >
            <span className="font-mono-tech">v0.1.0</span>
            <span className="inline-flex items-center gap-1">
              <RefreshCw className={`h-3 w-3 ${checkingUpdate ? 'animate-spin' : ''}`} />
              {checkingUpdate ? 'Verificando...' : 'Buscar Updates'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <div className="mx-auto max-w-6xl space-y-5">
          {availableUpdate && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B6F500]/50 bg-[#B6F500]/10 px-4 py-3">
              <div className="text-sm text-white">
                Nova versão disponível: <strong className="font-mono-tech text-[#B6F500]">v{availableUpdate.version}</strong>
              </div>
              <button
                onClick={installUpdate}
                className="inline-flex items-center gap-2 rounded-lg bg-[#B6F500] px-3.5 py-1.5 text-xs font-bold uppercase text-[#0B0D10] hover:bg-[#c8ff26] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Atualizar e Reiniciar
              </button>
            </div>
          )}

          {updateStatus && (
            <div className="rounded-lg border border-[#222834] bg-[#11141A] px-4 py-2.5 text-xs text-zinc-300">
              {updateStatus}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              telemetry={telemetry}
              junk={junk}
              appsCount={appsCount}
              gamesCount={gamesCount}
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
