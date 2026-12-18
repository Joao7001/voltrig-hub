use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use sysinfo::{Pid, ProcessRefreshKind, RefreshKind, System};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProcessMemInfo {
    pub pid: u32,
    pub name: String,
    pub memory_mb: f64,
    pub cpu_percent: f32,
    pub is_critical: bool,
    #[serde(default)]
    pub icon_base64: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryOverview {
    pub total_mb: f64,
    pub used_mb: f64,
    pub available_mb: f64,
    pub swap_total_mb: f64,
    pub swap_used_mb: f64,
    pub used_percent: f64,
    pub top_processes: Vec<ProcessMemInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryOptimizeResult {
    pub before_used_mb: f64,
    pub after_used_mb: f64,
    pub freed_mb: f64,
    pub message: String,
}

fn is_critical_process(name: &str) -> bool {
    let n = name.to_lowercase();
    let critical = [
        "system",
        "memory compression",
        "registry",
        "ntoskrnl.exe",
        "msmpeng.exe",
        "audiodg.exe",
        "smss.exe",
        "csrss.exe",
        "wininit.exe",
        "services.exe",
        "lsass.exe",
        "svchost.exe",
        "winlogon.exe",
        "dwm.exe",
        "explorer.exe",
        "systemd",
        "init",
        "kernel",
        "kthreadd",
        "xorg",
        "wayland",
        "pulseaudio",
        "pipewire",
        "dbus-daemon",
    ];
    critical.iter().any(|c| n == *c || n.starts_with("systemd-"))
}

static PROC_ICON_CACHE: OnceLock<Mutex<HashMap<String, Option<String>>>> = OnceLock::new();

#[cfg(target_os = "windows")]
fn resolve_process_icons(exe_paths: &[String]) -> HashMap<String, Option<String>> {
    let cache = PROC_ICON_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let mut missing = Vec::new();
    {
        let guard = cache.lock().unwrap_or_else(|e| e.into_inner());
        for p in exe_paths {
            if !p.is_empty() && !guard.contains_key(p) && !missing.contains(p) {
                missing.push(p.clone());
            }
        }
    }

    if !missing.is_empty() {
        let joined = missing.join("\n");
        let script = r#"
        Add-Type -AssemblyName System.Drawing
        $paths = $env:VR_EXE_PATHS -split "`n"
        $out = @{}
        foreach ($p in $paths) {
          $p = $p.Trim()
          if (-not $p) { continue }
          try {
            if (Test-Path -LiteralPath $p -PathType Leaf) {
              $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($p)
              if ($ico) {
                $bmp = $ico.ToBitmap()
                $ms = New-Object System.IO.MemoryStream
                $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
                $out[$p] = 'data:image/png;base64,' + [Convert]::ToBase64String($ms.ToArray())
                $ms.Dispose(); $bmp.Dispose(); $ico.Dispose()
              }
            }
          } catch {}
        }
        $out | ConvertTo-Json -Compress
        "#;
        let mut extracted: HashMap<String, String> = HashMap::new();
        if let Ok(out) = crate::hidden_command("powershell")
            .env("VR_EXE_PATHS", joined)
            .args(["-NoProfile", "-Command", script])
            .output()
        {
            let raw = String::from_utf8_lossy(&out.stdout);
            if let Ok(map) = serde_json::from_str::<HashMap<String, String>>(&raw) {
                extracted = map;
            }
        }
        let mut guard = cache.lock().unwrap_or_else(|e| e.into_inner());
        for p in missing {
            let val = extracted.get(&p).cloned();
            guard.insert(p, val);
        }
    }

    let guard = cache.lock().unwrap_or_else(|e| e.into_inner());
    guard.clone()
}

pub fn get_memory_overview(limit: usize) -> MemoryOverview {
    let mut sys = System::new_with_specifics(
        RefreshKind::nothing()
            .with_memory(sysinfo::MemoryRefreshKind::everything())
            .with_processes(ProcessRefreshKind::everything()),
    );
    sys.refresh_memory();
    sys.refresh_processes(sysinfo::ProcessesToUpdate::All, true);

    let total_mb = sys.total_memory() as f64 / (1024.0 * 1024.0);
    let used_mb = sys.used_memory() as f64 / (1024.0 * 1024.0);
    let available_mb = sys.available_memory() as f64 / (1024.0 * 1024.0);
    let swap_total_mb = sys.total_swap() as f64 / (1024.0 * 1024.0);
    let swap_used_mb = sys.used_swap() as f64 / (1024.0 * 1024.0);
    let used_percent = if total_mb > 0.0 {
        (used_mb / total_mb) * 100.0
    } else {
        0.0
    };

    let mut raw_procs: Vec<(ProcessMemInfo, String)> = sys
        .processes()
        .iter()
        .map(|(pid, proc_)| {
            let name = proc_.name().to_string_lossy().to_string();
            let mem_mb = proc_.memory() as f64 / (1024.0 * 1024.0);
            let exe = proc_
                .exe()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default();
            (
                ProcessMemInfo {
                    pid: pid.as_u32(),
                    is_critical: is_critical_process(&name),
                    name,
                    memory_mb: (mem_mb * 10.0).round() / 10.0,
                    cpu_percent: proc_.cpu_usage(),
                    icon_base64: None,
                },
                exe,
            )
        })
        .collect();

    raw_procs.sort_by(|a, b| {
        b.0.memory_mb
            .partial_cmp(&a.0.memory_mb)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    raw_procs.truncate(limit);

    #[cfg(target_os = "windows")]
    let icon_map = {
        let paths: Vec<String> = raw_procs.iter().map(|(_, e)| e.clone()).collect();
        resolve_process_icons(&paths)
    };

    let procs: Vec<ProcessMemInfo> = raw_procs
        .into_iter()
        .map(|(mut info, exe)| {
            #[cfg(target_os = "windows")]
            {
                if let Some(Some(b64)) = icon_map.get(&exe) {
                    info.icon_base64 = Some(b64.clone());
                }
            }
            let _ = exe;
            info
        })
        .collect();

    MemoryOverview {
        total_mb: total_mb.round(),
        used_mb: used_mb.round(),
        available_mb: available_mb.round(),
        swap_total_mb: swap_total_mb.round(),
        swap_used_mb: swap_used_mb.round(),
        used_percent: (used_percent * 10.0).round() / 10.0,
        top_processes: procs,
    }
}

pub fn optimize_memory() -> MemoryOptimizeResult {
    let before = get_memory_overview(1);

    #[cfg(target_os = "windows")]
    {
        // Trim working set of non-critical user processes safely via Win32 API in PowerShell
        let script = r#"
        Add-Type -TypeDefinition @"
        using System;
        using System.Runtime.InteropServices;
        public class MemTrim {
            [DllImport("psapi.dll")]
            public static extern bool EmptyWorkingSet(IntPtr hProcess);
        }
"@
        Get-Process | Where-Object { $_.WorkingSet64 -gt 50MB -and $_.ProcessName -notin @('System','Idle','csrss','wininit','lsass','services','smss','svchost','dwm') } | ForEach-Object {
            try { [MemTrim]::EmptyWorkingSet($_.Handle) | Out-Null } catch {}
        }
        [System.GC]::Collect()
        "#;
        let _ = crate::hidden_command("powershell")
            .args(["-NoProfile", "-Command", script])
            .output();
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = std::process::Command::new("sync").output();
    }

    let after = get_memory_overview(1);
    let freed = (before.used_mb - after.used_mb).max(0.0);

    MemoryOptimizeResult {
        before_used_mb: before.used_mb,
        after_used_mb: after.used_mb,
        freed_mb: freed.round(),
        message: if freed > 1.0 {
            format!("Memória otimizada! {:.0} MB liberados com segurança.", freed)
        } else {
            "Caches sincronizados e memória ociosa otimizada.".to_string()
        },
    }
}

pub fn kill_process_safe(pid: u32) -> Result<String, String> {
    let mut sys = System::new_all();
    sys.refresh_processes(sysinfo::ProcessesToUpdate::All, true);
    let target_pid = Pid::from_u32(pid);

    if let Some(proc_) = sys.process(target_pid) {
        let name = proc_.name().to_string_lossy().to_string();
        if is_critical_process(&name) {
            return Err(format!(
                "Bloqueado por segurança: '{}' é um processo crítico do sistema.",
                name
            ));
        }
        if proc_.kill() {
            Ok(format!("Processo '{}' (PID {}) encerrado.", name, pid))
        } else {
            Err(format!("Não foi possível encerrar '{}' (permissão negada).", name))
        }
    } else {
        Err("Processo não encontrado ou já encerrado.".to_string())
    }
}
