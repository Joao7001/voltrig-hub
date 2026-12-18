use serde::{Deserialize, Serialize};
use std::sync::{Mutex, OnceLock};
use sysinfo::{Components, CpuRefreshKind, Disks, RefreshKind, System};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ThermalSensor {
    pub label: String,
    pub temp_c: f32,
    pub max_c: Option<f32>,
    pub status: String, // "Normal", "Atenção", "Crítico"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuTelemetry {
    pub name: String,
    pub usage_percent: Option<f32>,
    pub temp_c: Option<f32>,
    pub vram_used_mb: Option<f32>,
    pub vram_total_mb: Option<f32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskTelemetry {
    pub name: String,
    pub mount_point: String,
    pub total_gb: f64,
    pub free_gb: f64,
    pub used_percent: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareTelemetry {
    pub cpu_brand: String,
    pub cpu_usage_percent: f32,
    pub cpu_cores_usage: Vec<f32>,
    pub cpu_freq_mhz: u64,
    pub cpu_temp_c: Option<f32>,
    pub ram_used_percent: f64,
    pub ram_used_gb: f64,
    pub ram_total_gb: f64,
    pub gpu: Option<GpuTelemetry>,
    pub sensors: Vec<ThermalSensor>,
    pub disks: Vec<DiskTelemetry>,
    pub os_name: String,
}

fn temp_status(t: f32) -> String {
    if t >= 85.0 {
        "Crítico".to_string()
    } else if t >= 70.0 {
        "Atenção".to_string()
    } else {
        "Normal".to_string()
    }
}

#[cfg(target_os = "windows")]
fn query_windows_cpu_temp() -> Option<f32> {
    let script = r#"
    try {
        $lhm = Get-CimInstance -Namespace root\LibreHardwareMonitor -ClassName Sensor -ErrorAction SilentlyContinue |
               Where-Object { $_.SensorType -eq 'Temperature' -and $_.Name -match 'CPU|Package|Tctl' } |
               Select-Object -First 1 -ExpandProperty Value
        if ($lhm) { [math]::Round([double]$lhm, 1); exit }
        $acpi = Get-CimInstance -Namespace root\wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction SilentlyContinue |
                Select-Object -First 1 -ExpandProperty CurrentTemperature
        if ($acpi) { [math]::Round(($acpi / 10.0) - 273.15, 1) }
    } catch {}
    "#;
    let out = crate::hidden_command("powershell")
        .args(["-NoProfile", "-Command", script])
        .output()
        .ok()?;
    let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
    let val: f32 = s.parse().ok()?;
    if val > 5.0 && val < 120.0 {
        Some(val)
    } else {
        None
    }
}

fn query_nvidia_gpu() -> Option<GpuTelemetry> {
    let out = crate::hidden_command("nvidia-smi")
        .args([
            "--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total",
            "--format=csv,noheader,nounits",
        ])
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    let line = String::from_utf8_lossy(&out.stdout).lines().next()?.trim().to_string();
    let parts: Vec<&str> = line.split(',').map(|s| s.trim()).collect();
    if parts.len() >= 5 {
        return Some(GpuTelemetry {
            name: parts[0].to_string(),
            usage_percent: parts[1].parse().ok(),
            temp_c: parts[2].parse().ok(),
            vram_used_mb: parts[3].parse().ok(),
            vram_total_mb: parts[4].parse().ok(),
        });
    }
    None
}

static SYS_STATE: OnceLock<Mutex<System>> = OnceLock::new();
#[cfg(target_os = "windows")]
static WIN_CPU_TEMP_CACHE: OnceLock<Mutex<(std::time::Instant, Option<f32>)>> = OnceLock::new();

pub fn get_hardware_telemetry() -> HardwareTelemetry {
    let mutex = SYS_STATE.get_or_init(|| {
        let mut s = System::new_with_specifics(
            RefreshKind::nothing()
                .with_cpu(CpuRefreshKind::everything())
                .with_memory(sysinfo::MemoryRefreshKind::everything()),
        );
        std::thread::sleep(std::time::Duration::from_millis(80));
        s.refresh_cpu_all();
        Mutex::new(s)
    });

    let mut sys = mutex.lock().unwrap_or_else(|e| e.into_inner());
    sys.refresh_cpu_all();
    sys.refresh_memory();

    let cpus = sys.cpus();
    let cpu_brand = cpus
        .first()
        .map(|c| c.brand().trim().to_string())
        .unwrap_or_else(|| "CPU".to_string());
    let cpu_usage_percent = (sys.global_cpu_usage() * 10.0).round() / 10.0;
    let cpu_cores_usage: Vec<f32> = cpus
        .iter()
        .map(|c| (c.cpu_usage() * 10.0).round() / 10.0)
        .collect();
    let cpu_freq_mhz = cpus.first().map(|c| c.frequency()).unwrap_or(0);

    let ram_total_gb = sys.total_memory() as f64 / (1024.0 * 1024.0 * 1024.0);
    let ram_used_gb = sys.used_memory() as f64 / (1024.0 * 1024.0 * 1024.0);
    let ram_used_percent = if ram_total_gb > 0.0 {
        (ram_used_gb / ram_total_gb) * 100.0
    } else {
        0.0
    };

    let components = Components::new_with_refreshed_list();
    let mut sensors: Vec<ThermalSensor> = components
        .iter()
        .filter_map(|c| {
            let t = c.temperature()?;
            if t <= 0.0 || t > 150.0 {
                return None;
            }
            Some(ThermalSensor {
                label: c.label().to_string(),
                temp_c: (t * 10.0).round() / 10.0,
                max_c: c.max().map(|m| (m * 10.0).round() / 10.0),
                status: temp_status(t),
            })
        })
        .collect();

    // Find explicit CPU temperature (never fall back to GPU temp!)
    let mut cpu_temp_c: Option<f32> = sensors
        .iter()
        .find(|s| {
            let l = s.label.to_lowercase();
            l.contains("cpu") || l.contains("k10temp") || l.contains("coretemp") || l.contains("tctl") || l.contains("package")
        })
        .map(|s| s.temp_c);

    #[cfg(target_os = "windows")]
    if cpu_temp_c.is_none() {
        let cache = WIN_CPU_TEMP_CACHE.get_or_init(|| {
            Mutex::new((std::time::Instant::now() - std::time::Duration::from_secs(30), None))
        });
        let mut guard = cache.lock().unwrap_or_else(|e| e.into_inner());
        if guard.0.elapsed().as_secs() >= 6 {
            guard.1 = query_windows_cpu_temp();
            guard.0 = std::time::Instant::now();
        }
        cpu_temp_c = guard.1;
        if let Some(ct) = cpu_temp_c {
            sensors.push(ThermalSensor {
                label: "CPU (Placa / Sensor Térmico)".to_string(),
                temp_c: ct,
                max_c: Some(95.0),
                status: temp_status(ct),
            });
        }
    }

    let gpu = query_nvidia_gpu();
    if let Some(ref g) = gpu {
        if let Some(gt) = g.temp_c {
            sensors.push(ThermalSensor {
                label: format!("GPU ({})", g.name),
                temp_c: gt,
                max_c: Some(90.0),
                status: temp_status(gt),
            });
        }
    }

    let disks_list = Disks::new_with_refreshed_list();
    let disks: Vec<DiskTelemetry> = disks_list
        .iter()
        .filter(|d| d.total_space() > 0)
        .map(|d| {
            let total_gb = d.total_space() as f64 / (1024.0 * 1024.0 * 1024.0);
            let free_gb = d.available_space() as f64 / (1024.0 * 1024.0 * 1024.0);
            let used_percent = ((total_gb - free_gb) / total_gb) * 100.0;
            DiskTelemetry {
                name: d.name().to_string_lossy().to_string(),
                mount_point: d.mount_point().to_string_lossy().to_string(),
                total_gb: (total_gb * 10.0).round() / 10.0,
                free_gb: (free_gb * 10.0).round() / 10.0,
                used_percent: (used_percent * 10.0).round() / 10.0,
            }
        })
        .collect();

    let os_name = System::long_os_version().unwrap_or_else(|| std::env::consts::OS.to_string());

    HardwareTelemetry {
        cpu_brand,
        cpu_usage_percent,
        cpu_cores_usage,
        cpu_freq_mhz,
        cpu_temp_c,
        ram_used_percent: (ram_used_percent * 10.0).round() / 10.0,
        ram_used_gb: (ram_used_gb * 10.0).round() / 10.0,
        ram_total_gb: (ram_total_gb * 10.0).round() / 10.0,
        gpu,
        sensors,
        disks,
        os_name,
    }
}

pub fn get_network_ping() -> Option<u64> {
    use std::net::{SocketAddr, TcpStream};
    use std::time::{Duration, Instant};

    let targets: [SocketAddr; 2] = [
        "1.1.1.1:443".parse().ok()?,
        "8.8.8.8:443".parse().ok()?,
    ];
    let timeout = Duration::from_millis(1500);

    for addr in targets {
        let start = Instant::now();
        if TcpStream::connect_timeout(&addr, timeout).is_ok() {
            return Some(start.elapsed().as_millis() as u64);
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn telemetry_reads_cpu_and_ram() {
        let t = get_hardware_telemetry();
        assert!(t.ram_total_gb > 0.0);
        assert!(!t.cpu_cores_usage.is_empty());
    }
}
