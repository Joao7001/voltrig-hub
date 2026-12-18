import { invoke } from '@tauri-apps/api/core';
import type {
  CleanResult,
  DriverInfo,
  DriverUpdateResult,
  HardwareTelemetry,
  InstalledApp,
  JunkCategory,
  LargeFileEntry,
  MemoryOptimizeResult,
  MemoryOverview,
  PendingUpdate,
  UninstallResult,
} from '../types';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i >= 2 ? 2 : 0)} ${sizes[i]}`;
}

export function formatMb(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(0)} MB`;
}

// --- Demo state for browser preview when outside Tauri desktop shell ---
let demoJunk: JunkCategory[] = [
  {
    id: 'user_temp',
    name: 'Arquivos Temporários do Usuário',
    description: 'Arquivos temporários de aplicativos e instaladores que não são mais necessários.',
    path: 'C:\\Users\\Usuario\\AppData\\Local\\Temp',
    size_bytes: 1_420_000_000,
    file_count: 1842,
    safe_by_default: true,
  },
  {
    id: 'win_update_cache',
    name: 'Cache do Windows Update',
    description: 'Instaladores antigos baixados pelo Windows Update.',
    path: 'C:\\Windows\\SoftwareDistribution\\Download',
    size_bytes: 2_310_000_000,
    file_count: 312,
    safe_by_default: true,
  },
  {
    id: 'chrome_cache',
    name: 'Cache do Google Chrome',
    description: 'Imagens e scripts em cache do navegador (não apaga senhas nem histórico).',
    path: 'C:\\Users\\Usuario\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\Cache',
    size_bytes: 685_000_000,
    file_count: 4290,
    safe_by_default: true,
  },
  {
    id: 'win_prefetch',
    name: 'Crash Dumps & Relatórios',
    description: 'Relatórios de falhas e arquivos de diagnóstico antigos.',
    path: 'C:\\Windows\\Minidump',
    size_bytes: 145_000_000,
    file_count: 18,
    safe_by_default: true,
  },
  {
    id: 'thumb_cache',
    name: 'Cache de Miniaturas',
    description: 'Miniaturas de imagens e vídeos reconstruídas automaticamente.',
    path: 'C:\\Users\\Usuario\\AppData\\Local\\Microsoft\\Windows\\Explorer',
    size_bytes: 94_000_000,
    file_count: 64,
    safe_by_default: false,
  },
];

let demoApps: InstalledApp[] = [
  {
    id: 'steam-730',
    name: 'Counter-Strike 2',
    publisher: 'Valve',
    version: 'Steam',
    size_mb: 34800,
    category: 'Game',
    source: 'Steam',
    uninstall_cmd: 'steam://uninstall/730',
  },
  {
    id: 'epic-fn',
    name: 'Fortnite',
    publisher: 'Epic Games',
    version: '32.10',
    size_mb: 68200,
    category: 'Game',
    source: 'Epic Games',
    uninstall_cmd: 'com.epicgames.launcher://apps/Fortnite?action=uninstall',
  },
  {
    id: 'riot-val',
    name: 'VALORANT',
    publisher: 'Riot Games',
    version: '9.11',
    size_mb: 28400,
    category: 'Game',
    source: 'Riot Client',
    uninstall_cmd: 'C:\\Riot Games\\Riot Client\\RiotClientServices.exe --uninstall-product=valorant',
  },
  {
    id: 'app-discord',
    name: 'Discord',
    publisher: 'Discord Inc.',
    version: '1.0.9168',
    size_mb: 420,
    category: 'App',
    source: 'Windows',
    uninstall_cmd: 'Update.exe --uninstall',
  },
  {
    id: 'app-spotify',
    name: 'Spotify',
    publisher: 'Spotify AB',
    version: '1.2.50',
    size_mb: 310,
    category: 'App',
    source: 'Windows',
    uninstall_cmd: 'Spotify.exe --uninstall',
  },
  {
    id: 'app-obs',
    name: 'OBS Studio',
    publisher: 'OBS Project',
    version: '30.2.3',
    size_mb: 590,
    category: 'App',
    source: 'Windows',
    uninstall_cmd: 'C:\\Program Files\\obs-studio\\uninstall.exe',
  },
  {
    id: 'rt-vcpp',
    name: 'Microsoft Visual C++ 2015-2022 Redistributable (x64)',
    publisher: 'Microsoft Corporation',
    version: '14.40.33810',
    size_mb: 28,
    category: 'Runtime',
    source: 'Windows',
    uninstall_cmd: 'msiexec /x {VC-REDIST}',
  },
];

let demoRamUsedMb = 10420;

export const api = {
  async scanJunk(): Promise<JunkCategory[]> {
    if (isTauriRuntime()) return invoke('scan_junk');
    return [...demoJunk];
  },

  async cleanJunkPaths(paths: string[]): Promise<CleanResult> {
    if (isTauriRuntime()) return invoke('clean_junk_paths', { paths });
    let freed = 0;
    let count = 0;
    demoJunk = demoJunk.map((item) => {
      if (paths.includes(item.path)) {
        freed += item.size_bytes;
        count += item.file_count;
        return { ...item, size_bytes: 0, file_count: 0 };
      }
      return item;
    });
    return { deleted_files: count, freed_bytes: freed, errors: [] };
  },

  async scanLargeFiles(rootPath: string | null, minSizeMb: number): Promise<LargeFileEntry[]> {
    if (isTauriRuntime()) return invoke('scan_large_files', { rootPath, minSizeMb });
    return [
      {
        path: 'C:\\Users\\Usuario\\Downloads\\Win11_24H2_BrazilianPortuguese_x64.iso',
        name: 'Win11_24H2_BrazilianPortuguese_x64.iso',
        size_bytes: 5_840_000_000,
        is_dir: false,
        extension: 'iso',
      },
      {
        path: 'C:\\Users\\Usuario\\Videos\\Gameplay_Rank_Clip_4K.mp4',
        name: 'Gameplay_Rank_Clip_4K.mp4',
        size_bytes: 2_190_000_000,
        is_dir: false,
        extension: 'mp4',
      },
      {
        path: 'C:\\Users\\Usuario\\Downloads\\Installer_Pack_Old.zip',
        name: 'Installer_Pack_Old.zip',
        size_bytes: 920_000_000,
        is_dir: false,
        extension: 'zip',
      },
    ];
  },

  async listInstalledApps(): Promise<InstalledApp[]> {
    if (isTauriRuntime()) return invoke('list_installed_apps');
    return [...demoApps];
  },

  async uninstallApp(uninstallCmd: string): Promise<UninstallResult> {
    if (isTauriRuntime()) return invoke('uninstall_app', { uninstallCmd });
    demoApps = demoApps.filter((a) => a.uninstall_cmd !== uninstallCmd);
    return {
      success: true,
      message: 'Desinstalador simulado executado (no app desktop abre o desinstalador real do Windows/Steam).',
    };
  },

  async listDrivers(): Promise<DriverInfo[]> {
    if (isTauriRuntime()) return invoke('list_drivers');
    return [
      {
        id: 'drv-1',
        device_name: 'NVIDIA GeForce RTX 3060',
        device_class: 'DISPLAY',
        provider: 'NVIDIA',
        version: '32.0.15.6614',
        date: '2026-10-22',
        hardware_id: 'PCI\\VEN_10DE&DEV_2504',
        status: 'Assinado / OK',
        official_url: 'https://www.nvidia.com/Download/index.aspx',
      },
      {
        id: 'drv-2',
        device_name: 'Realtek High Definition Audio',
        device_class: 'MEDIA',
        provider: 'Realtek Semiconductor Corp.',
        version: '6.0.9685.1',
        date: '2026-06-11',
        hardware_id: 'HDAUDIO\\FUNC_01&VEN_10EC',
        status: 'Assinado / OK',
        official_url: 'https://www.realtek.com/en/downloads',
      },
      {
        id: 'drv-3',
        device_name: 'Intel(R) Wi-Fi 6 AX201 160MHz',
        device_class: 'NET',
        provider: 'Intel Corporation',
        version: '23.60.1.2',
        date: '2026-08-04',
        hardware_id: 'PCI\\VEN_8086&DEV_06F0',
        status: 'Assinado / OK',
        official_url: 'https://www.intel.com/content/www/us/en/support/detect.html',
      },
      {
        id: 'drv-4',
        device_name: 'AMD Ryzen Chipset / PCIe Controller',
        device_class: 'SYSTEM',
        provider: 'Advanced Micro Devices, Inc.',
        version: '6.07.22.037',
        date: '2026-07-19',
        hardware_id: 'PCI\\VEN_1022&DEV_1480',
        status: 'Assinado / OK',
        official_url: 'https://www.amd.com/en/support',
      },
    ];
  },

  async triggerDriverUpdate(): Promise<DriverUpdateResult> {
    if (isTauriRuntime()) return invoke('trigger_driver_update');
    return {
      success: true,
      method: 'Windows Update (Drivers)',
      output: 'Verificação concluída.',
    };
  },

  async checkPendingUpdates(): Promise<PendingUpdate[]> {
    if (isTauriRuntime()) return invoke('check_pending_updates');
    return [
      {
        id: 'drv-update-1',
        name: 'NVIDIA - Display - 32.0.15.6636',
        current_version: 'Instalado',
        available_version: '12/2026',
        source: 'Windows Driver',
        category: 'Driver',
      },
    ];
  },

  async installSingleUpdate(id: string, source: string): Promise<DriverUpdateResult> {
    if (isTauriRuntime()) return invoke('install_single_update', { id, source });
    return {
      success: true,
      method: `Atualizado em segundo plano: ${id}`,
      output: `${id} atualizado silenciosamente com sucesso (Demo).`,
    };
  },

  async installAllDriverUpdates(): Promise<DriverUpdateResult> {
    if (isTauriRuntime()) return invoke('install_all_driver_updates');
    return {
      success: true,
      method: 'Atualização em Segundo Plano Concluída',
      output: 'Todos os drivers pendentes foram baixados e instalados em segundo plano (Demo).',
    };
  },

  async getMemoryOverview(): Promise<MemoryOverview> {
    if (isTauriRuntime()) return invoke('get_memory_overview');
    const total = 16384;
    const jitter = Math.round((Math.random() - 0.5) * 160);
    const used = Math.min(total - 1024, Math.max(4200, demoRamUsedMb + jitter));
    return {
      total_mb: total,
      used_mb: used,
      available_mb: total - used,
      swap_total_mb: 4096,
      swap_used_mb: 612,
      used_percent: Number(((used / total) * 100).toFixed(1)),
      top_processes: [
        { pid: 4120, name: 'chrome.exe', memory_mb: 1840.5, cpu_percent: 4.2, is_critical: false },
        { pid: 9812, name: 'Discord.exe', memory_mb: 642.0, cpu_percent: 1.4, is_critical: false },
        { pid: 3104, name: 'steamwebhelper.exe', memory_mb: 488.3, cpu_percent: 0.9, is_critical: false },
        { pid: 1840, name: 'Spotify.exe', memory_mb: 312.7, cpu_percent: 0.5, is_critical: false },
        { pid: 880, name: 'svchost.exe', memory_mb: 248.1, cpu_percent: 0.3, is_critical: true },
        { pid: 1204, name: 'dwm.exe', memory_mb: 194.2, cpu_percent: 1.1, is_critical: true },
      ],
    };
  },

  async optimizeMemory(): Promise<MemoryOptimizeResult> {
    if (isTauriRuntime()) return invoke('optimize_memory');
    const before = demoRamUsedMb;
    const freed = Math.min(2650, Math.max(900, Math.round(before * 0.22)));
    demoRamUsedMb = Math.max(4500, before - freed);
    return {
      before_used_mb: before,
      after_used_mb: demoRamUsedMb,
      freed_mb: freed,
      message: `Memória otimizada! ${freed} MB liberados com segurança.`,
    };
  },

  async killProcess(pid: number): Promise<string> {
    if (isTauriRuntime()) return invoke('kill_process', { pid });
    return `Processo PID ${pid} encerrado (modo demo).`;
  },

  async getHardwareTelemetry(): Promise<HardwareTelemetry> {
    if (isTauriRuntime()) return invoke('get_hardware_telemetry');
    const cpuBase = 24 + Math.random() * 18;
    const cores = Array.from({ length: 12 }, () =>
      Number(Math.min(98, Math.max(4, cpuBase + (Math.random() - 0.5) * 28)).toFixed(1))
    );
    const gpuUsage = Number((32 + Math.random() * 20).toFixed(1));
    const cpuTemp = Number((54 + Math.random() * 8).toFixed(1));
    const gpuTemp = Number((58 + Math.random() * 7).toFixed(1));
    return {
      cpu_brand: 'AMD Ryzen 5 5600X 6-Core Processor',
      cpu_usage_percent: Number(cpuBase.toFixed(1)),
      cpu_cores_usage: cores,
      cpu_freq_mhz: 4250,
      cpu_temp_c: cpuTemp,
      ram_used_percent: Number(((demoRamUsedMb / 16384) * 100).toFixed(1)),
      ram_used_gb: Number((demoRamUsedMb / 1024).toFixed(1)),
      ram_total_gb: 16.0,
      gpu: {
        name: 'NVIDIA GeForce RTX 3060',
        usage_percent: gpuUsage,
        temp_c: gpuTemp,
        vram_used_mb: 3420,
        vram_total_mb: 12288,
      },
      sensors: [
        { label: 'CPU Package (Tctl/Tdie)', temp_c: cpuTemp, max_c: 95, status: cpuTemp >= 70 ? 'Atenção' : 'Normal' },
        { label: 'GPU (RTX 3060)', temp_c: gpuTemp, max_c: 90, status: 'Normal' },
        { label: 'NVMe SSD (C:)', temp_c: 41.5, max_c: 70, status: 'Normal' },
        { label: 'Placa-mãe (Chipset)', temp_c: 46.0, max_c: 80, status: 'Normal' },
      ],
      disks: [
        { name: 'NVMe Kingston 1TB', mount_point: 'C:\\', total_gb: 931.5, free_gb: 312.4, used_percent: 66.5 },
        { name: 'SSD Games 2TB', mount_point: 'D:\\', total_gb: 1863.0, free_gb: 740.2, used_percent: 60.3 },
      ],
      os_name: 'Windows 11 Pro (Preview Demo)',
    };
  },

  async getNetworkPing(): Promise<number | null> {
    if (isTauriRuntime()) return invoke('get_network_ping');
    return Math.round(12 + Math.random() * 6);
  },
};
