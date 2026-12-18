export interface JunkCategory {
  id: string;
  name: string;
  description: string;
  path: string;
  size_bytes: number;
  file_count: number;
  safe_by_default: boolean;
}

export interface CleanResult {
  deleted_files: number;
  freed_bytes: number;
  errors: string[];
}

export interface LargeFileEntry {
  path: string;
  name: string;
  size_bytes: number;
  is_dir: boolean;
  extension: string;
}

export type AppCategory = 'Game' | 'App' | 'Runtime';

export interface InstalledApp {
  id: string;
  name: string;
  publisher: string;
  version: string;
  size_mb: number;
  category: AppCategory;
  source: string;
  uninstall_cmd: string;
  install_location?: string | null;
  icon_base64?: string | null;
}

export interface UninstallResult {
  success: boolean;
  message: string;
}

export interface DriverInfo {
  id: string;
  device_name: string;
  device_class: string;
  provider: string;
  version: string;
  date: string;
  hardware_id: string;
  status: string;
  official_url?: string | null;
}

export interface DriverUpdateResult {
  success: boolean;
  method: string;
  output: string;
}

export interface PendingUpdate {
  id: string;
  name: string;
  current_version: string;
  available_version: string;
  source: string;
  category: string;
}

export interface ProcessMemInfo {
  pid: number;
  name: string;
  memory_mb: number;
  cpu_percent: number;
  is_critical: boolean;
  icon_base64?: string | null;
}

export interface MemoryOverview {
  total_mb: number;
  used_mb: number;
  available_mb: number;
  swap_total_mb: number;
  swap_used_mb: number;
  used_percent: number;
  top_processes: ProcessMemInfo[];
}

export interface MemoryOptimizeResult {
  before_used_mb: number;
  after_used_mb: number;
  freed_mb: number;
  message: string;
}

export interface ThermalSensor {
  label: string;
  temp_c: number;
  max_c?: number | null;
  status: 'Normal' | 'Atenção' | 'Crítico' | string;
}

export interface GpuTelemetry {
  name: string;
  usage_percent?: number | null;
  temp_c?: number | null;
  vram_used_mb?: number | null;
  vram_total_mb?: number | null;
}

export interface DiskTelemetry {
  name: string;
  mount_point: string;
  total_gb: number;
  free_gb: number;
  used_percent: number;
}

export interface HardwareTelemetry {
  cpu_brand: string;
  cpu_usage_percent: number;
  cpu_cores_usage: number[];
  cpu_freq_mhz: number;
  cpu_temp_c?: number | null;
  ram_used_percent: number;
  ram_used_gb: number;
  ram_total_gb: number;
  gpu?: GpuTelemetry | null;
  sensors: ThermalSensor[];
  disks: DiskTelemetry[];
  os_name: string;
}

export type HubTab =
  | 'dashboard'
  | 'cleaner'
  | 'apps'
  | 'drivers'
  | 'memory'
  | 'thermals';
