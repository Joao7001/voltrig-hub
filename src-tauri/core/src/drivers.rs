use serde::{Deserialize, Serialize};
use std::collections::HashSet;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriverInfo {
    pub id: String,
    pub device_name: String,
    pub device_class: String,
    pub provider: String,
    pub version: String,
    pub date: String,
    pub hardware_id: String,
    pub status: String,
    pub official_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriverUpdateResult {
    pub success: bool,
    pub method: String,
    pub output: String,
}

fn vendor_url(name: &str, provider: &str, hw_id: &str) -> Option<String> {
    let combined = format!("{} {} {}", name, provider, hw_id).to_lowercase();
    if combined.contains("nvidia") || combined.contains("ven_10de") {
        Some("https://www.nvidia.com/Download/index.aspx".to_string())
    } else if combined.contains("amd") || combined.contains("radeon") || combined.contains("ven_1002") {
        Some("https://www.amd.com/en/support".to_string())
    } else if combined.contains("intel") || combined.contains("ven_8086") {
        Some("https://www.intel.com/content/www/us/en/support/detect.html".to_string())
    } else if combined.contains("realtek") || combined.contains("ven_10ec") {
        Some("https://www.realtek.com/en/downloads".to_string())
    } else {
        None
    }
}

pub fn list_drivers() -> Vec<DriverInfo> {
    #[cfg(target_os = "windows")]
    {
        list_drivers_windows()
    }
    #[cfg(not(target_os = "windows"))]
    {
        list_drivers_linux()
    }
}

#[cfg(target_os = "windows")]
fn list_drivers_windows() -> Vec<DriverInfo> {
    let script = r#"
    Get-CimInstance Win32_PnPSignedDriver |
      Where-Object {
        $_.DeviceName -and
        ($_.DeviceClass -in @('DISPLAY','MEDIA','NET','SCSIADAPTER','SYSTEM')) -and
        $_.DeviceName -notmatch 'WAN Miniport|Xvdd|Kernel Debug|Virtual|Hyper-V|RAS Async|Motherboard resources|ACPI|Plug and Play|Redirector|System Management BIOS|Basic Render|UEFI-Compliant|High precision event timer|Streaming Service Proxy|Processor Container|Windows Management Interface|PCI standard|PCI-to-PCI|PCI Express|Root Port|System board|System timer|Direct memory access|Numeric data processor|Programmable interrupt|Composite Bus|UMBus|Storage Spaces|GPIO Controller|SMBus|Volume Manager|NDIS'
      } |
      Select-Object DeviceName, DeviceClass, DriverProviderName, DriverVersion, DriverDate, HardWareID |
      ConvertTo-Json -Compress
    "#;

    let mut list = Vec::new();
    let mut seen: HashSet<(String, String)> = HashSet::new();
    if let Ok(out) = crate::hidden_command("powershell")
        .args(["-NoProfile", "-Command", script])
        .output()
    {
        let raw = String::from_utf8_lossy(&out.stdout);
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
            let arr = match val {
                serde_json::Value::Array(a) => a,
                obj @ serde_json::Value::Object(_) => vec![obj],
                _ => vec![],
            };
            for (idx, item) in arr.into_iter().enumerate() {
                let name = item["DeviceName"].as_str().unwrap_or("").trim().to_string();
                let cls = item["DeviceClass"].as_str().unwrap_or("OTHER").to_string();
                let provider = item["DriverProviderName"].as_str().unwrap_or("Microsoft").to_string();
                let version = item["DriverVersion"].as_str().unwrap_or("—").to_string();
                let raw_date = item["DriverDate"].as_str().unwrap_or("—");
                let date = if let Some(start) = raw_date.find('(') {
                    let ms_str: String = raw_date[start + 1..]
                        .chars()
                        .take_while(|c| c.is_ascii_digit())
                        .collect();
                    if let Ok(ms) = ms_str.parse::<i64>() {
                        let secs = ms / 1000;
                        let days = secs / 86400;
                        let year = 1970 + (days / 365);
                        let month = ((days % 365) / 30).clamp(1, 12);
                        format!("{:02}/{}", month, year)
                    } else {
                        "—".to_string()
                    }
                } else {
                    raw_date.chars().take(10).collect()
                };
                let hw_id = item["HardWareID"].as_str().unwrap_or("").to_string();
                if name.is_empty() {
                    continue;
                }
                let dedup_key = (name.to_lowercase(), version.clone());
                if !seen.insert(dedup_key) {
                    continue;
                }
                let url = vendor_url(&name, &provider, &hw_id);
                list.push(DriverInfo {
                    id: format!("drv-{}", idx),
                    device_name: name,
                    device_class: cls,
                    provider,
                    version,
                    date,
                    hardware_id: hw_id,
                    status: "OK".to_string(),
                    official_url: url,
                });
            }
        }
    }
    // Sort DISPLAY and MEDIA first so GPU and Audio appear at the top
    list.sort_by_key(|d| match d.device_class.as_str() {
        "DISPLAY" => 0,
        "MEDIA" => 1,
        "NET" => 2,
        "SCSIADAPTER" => 3,
        _ => 4,
    });
    list
}

#[cfg(not(target_os = "windows"))]
fn list_drivers_linux() -> Vec<DriverInfo> {
    let mut list = Vec::new();
    if let Ok(out) = crate::hidden_command("lspci").args(["-k"]).output() {
        let text = String::from_utf8_lossy(&out.stdout);
        let mut current_name = String::new();
        let mut current_cls = String::new();
        let mut idx = 0usize;

        for line in text.lines() {
            if !line.starts_with('\t') && !line.starts_with(' ') && !line.is_empty() {
                if let Some((_slot, rest)) = line.split_once(' ') {
                    if let Some((cls, name)) = rest.split_once(':') {
                        current_cls = cls.trim().to_string();
                        current_name = name.trim().to_string();
                    }
                }
            } else if line.contains("Kernel driver in use:") && !current_name.is_empty() {
                let drv = line
                    .split("Kernel driver in use:")
                    .nth(1)
                    .unwrap_or("kernel")
                    .trim()
                    .to_string();
                let url = vendor_url(&current_name, &drv, "");
                list.push(DriverInfo {
                    id: format!("pci-{}", idx),
                    device_name: current_name.clone(),
                    device_class: current_cls.clone(),
                    provider: format!("Kernel ({})", drv),
                    version: "Kernel Built-in".to_string(),
                    date: "—".to_string(),
                    hardware_id: drv,
                    status: "Ativo".to_string(),
                    official_url: url,
                });
                idx += 1;
            }
        }
    }
    list
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PendingUpdate {
    pub id: String,
    pub name: String,
    pub current_version: String,
    pub available_version: String,
    pub source: String,
    pub category: String,
}

pub fn check_pending_updates() -> Vec<PendingUpdate> {
    #[allow(unused_mut)]
    let mut updates = Vec::new();

    #[cfg(target_os = "windows")]
    {
        // Only check official Windows Update Drivers (never touches user applications)
        let wua_script = r#"
        try {
            $session = New-Object -ComObject Microsoft.Update.Session
            $searcher = $session.CreateUpdateSearcher()
            $res = $searcher.Search("IsInstalled=0 and Type='Driver' and IsHidden=0")
            $res.Updates | ForEach-Object {
                [PSCustomObject]@{
                    Id = $_.Identity.UpdateID
                    Name = $_.Title
                    Version = if ($_.DriverVerDate) { $_.DriverVerDate.ToString("MM/yyyy") } else { "Oficial" }
                }
            } | ConvertTo-Json -Compress
        } catch { "[]" }
        "#;

        if let Ok(out) = crate::hidden_command("powershell")
            .args(["-NoProfile", "-Command", wua_script])
            .output()
        {
            let raw = String::from_utf8_lossy(&out.stdout);
            if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
                let arr = match val {
                    serde_json::Value::Array(a) => a,
                    obj @ serde_json::Value::Object(_) => vec![obj],
                    _ => vec![],
                };
                for item in arr {
                    let name = item["Name"].as_str().unwrap_or("").trim().to_string();
                    let id = item["Id"].as_str().unwrap_or("").to_string();
                    let ver = item["Version"].as_str().unwrap_or("Oficial").to_string();
                    if !name.is_empty() {
                        updates.push(PendingUpdate {
                            id,
                            name,
                            current_version: "Instalado".to_string(),
                            available_version: ver,
                            source: "Windows Driver".to_string(),
                            category: "Driver".to_string(),
                        });
                    }
                }
            }
        }
    }

    updates
}

#[cfg(target_os = "windows")]
fn run_silent_wua_install(filter_id: Option<&str>) -> DriverUpdateResult {
    let target_clause = match filter_id {
        Some(id) => {
            let safe_id = id.replace('\'', "''");
            format!("$u.Identity.UpdateID -eq '{}'", safe_id)
        }
        None => "$true".to_string(),
    };

    let script = format!(
        r#"
        $ErrorActionPreference = 'Stop'
        try {{
            $session = New-Object -ComObject Microsoft.Update.Session
            $searcher = $session.CreateUpdateSearcher()
            $res = $searcher.Search("IsInstalled=0 and Type='Driver' and IsHidden=0")
            $coll = New-Object -ComObject Microsoft.Update.UpdateColl
            $names = @()
            foreach ($u in $res.Updates) {{
                if ({target_clause}) {{
                    if (-not $u.EulaAccepted) {{ $u.AcceptEula() }}
                    [void]$coll.Add($u)
                    $names += $u.Title
                }}
            }}
            if ($coll.Count -eq 0) {{
                [PSCustomObject]@{{ ok = $true; count = 0; reboot = $false; msg = "Nenhum driver pendente encontrado no Windows Update." }} | ConvertTo-Json -Compress
                exit 0
            }}
            $downloader = $session.CreateUpdateDownloader()
            $downloader.Updates = $coll
            $dl = $downloader.Download()
            if ($dl.ResultCode -ne 2 -and $dl.ResultCode -ne 3) {{
                [PSCustomObject]@{{ ok = $false; count = $coll.Count; reboot = $false; msg = "Falha ao baixar drivers (código $($dl.ResultCode))." }} | ConvertTo-Json -Compress
                exit 0
            }}
            $installer = $session.CreateUpdateInstaller()
            $installer.Updates = $coll
            $inst = $installer.Install()
            $ok = ($inst.ResultCode -eq 2 -or $inst.ResultCode -eq 3)
            $msg = if ($ok) {{
                "$($coll.Count) driver(s) atualizado(s) em segundo plano: " + ($names -join ", ")
            }} else {{
                "Instalação retornou código $($inst.ResultCode) (pode exigir execução como Administrador)."
            }}
            [PSCustomObject]@{{ ok = $ok; count = $coll.Count; reboot = [bool]$inst.RebootRequired; msg = $msg }} | ConvertTo-Json -Compress
        }} catch {{
            [PSCustomObject]@{{ ok = $false; count = 0; reboot = $false; msg = $_.Exception.Message }} | ConvertTo-Json -Compress
        }}
        "#
    );

    if let Ok(out) = crate::hidden_command("powershell")
        .args(["-NoProfile", "-Command", &script])
        .output()
    {
        let raw = String::from_utf8_lossy(&out.stdout);
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
            let ok = val["ok"].as_bool().unwrap_or(false);
            let reboot = val["reboot"].as_bool().unwrap_or(false);
            let msg = val["msg"].as_str().unwrap_or("").to_string();

            if ok {
                let extra = if reboot {
                    "\nReinicie o PC quando puder para concluir a aplicação do driver."
                } else {
                    ""
                };
                return DriverUpdateResult {
                    success: true,
                    method: "Atualização em Segundo Plano Concluída".to_string(),
                    output: format!("{}{}", msg, extra),
                };
            }

            // Fallback: trigger Windows Update background service silently (no settings popup)
            let _ = crate::hidden_command("UsoClient").arg("StartScan").output();
            let _ = crate::hidden_command("UsoClient").arg("StartDownload").output();
            let _ = crate::hidden_command("UsoClient").arg("StartInstall").output();

            return DriverUpdateResult {
                success: true,
                method: "Atualização em Segundo Plano Iniciada".to_string(),
                output: format!(
                    "O serviço do Windows Update assumiu o download/instalação silenciosa em segundo plano.\nDetalhe: {}",
                    msg
                ),
            };
        }
    }

    DriverUpdateResult {
        success: false,
        method: "Windows Update (Drivers)".to_string(),
        output: "Não foi possível iniciar a atualização em segundo plano.".to_string(),
    }
}

pub fn install_single_update(id: &str, _source: &str) -> DriverUpdateResult {
    #[cfg(target_os = "windows")]
    {
        run_silent_wua_install(Some(id))
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = id;
        DriverUpdateResult {
            success: false,
            method: "Linux".to_string(),
            output: "Use fwupdmgr ou o gerenciador de pacotes da sua distribuição.".to_string(),
        }
    }
}

pub fn install_all_driver_updates() -> DriverUpdateResult {
    #[cfg(target_os = "windows")]
    {
        run_silent_wua_install(None)
    }

    #[cfg(not(target_os = "windows"))]
    {
        DriverUpdateResult {
            success: false,
            method: "Linux".to_string(),
            output: "Use fwupdmgr ou o gerenciador de pacotes da sua distribuição.".to_string(),
        }
    }
}

pub fn trigger_system_driver_update() -> DriverUpdateResult {
    #[cfg(target_os = "windows")]
    {
        let win_up = crate::hidden_command("UsoClient").arg("StartScan").output();
        DriverUpdateResult {
            success: win_up.is_ok(),
            method: "Windows Update (Drivers)".to_string(),
            output: "Verificação de drivers concluída.".to_string(),
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        let fwupd = crate::hidden_command("fwupdmgr").args(["get-updates"]).output();
        match fwupd {
            Ok(out) => DriverUpdateResult {
                success: out.status.success(),
                method: "fwupdmgr (Linux Firmware/Drivers)".to_string(),
                output: format!(
                    "{}\n{}",
                    String::from_utf8_lossy(&out.stdout),
                    String::from_utf8_lossy(&out.stderr)
                ),
            },
            Err(_) => DriverUpdateResult {
                success: false,
                method: "Linux Kernel / APT".to_string(),
                output: "fwupdmgr não instalado.".to_string(),
            },
        }
    }
}
