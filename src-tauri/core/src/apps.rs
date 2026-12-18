use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum AppCategory {
    Game,
    App,
    Runtime,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledApp {
    pub id: String,
    pub name: String,
    pub publisher: String,
    pub version: String,
    pub size_mb: u64,
    pub category: AppCategory,
    pub source: String,
    pub uninstall_cmd: String,
    pub install_location: Option<String>,
    #[serde(default)]
    pub icon_base64: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UninstallResult {
    pub success: bool,
    pub message: String,
}

fn classify_app(name: &str, publisher: &str, source: &str) -> AppCategory {
    let n = name.to_lowercase();
    let p = publisher.to_lowercase();
    let s = source.to_lowercase();

    let non_game_tools = [
        "launcher",
        "ea app",
        "obs studio",
        "soundpad",
        "hoyoplay",
        "riot vanguard",
        "vanguard",
        "roblox player",
        "roblox studio",
        "riot client",
        "ubisoft connect",
        "battle.net",
        "gog galaxy",
        "wallpaper engine",
        "lossless scaling",
        "3dmark",
        "geforce",
        "steamworks",
        "steamvr",
        "steam client",
        "proton ",
        "steamlinuxruntime",
    ];
    if n == "steam" || non_game_tools.iter().any(|k| n.contains(k)) {
        return AppCategory::App;
    }

    if s.contains("steam") || s.contains("epic") || s.contains("lutris") || s.contains("riot") {
        return AppCategory::Game;
    }

    let game_keywords = [
        "counter-strike",
        "valorant",
        "league of legends",
        "fortnite",
        "minecraft",
        "cyberpunk",
        "gta",
        "grand theft auto",
        "elden ring",
        "apex legends",
        "dota",
        "overwatch",
        "roblox",
        "genshin",
        "call of duty",
        "rocket league",
        "brawlhalla",
        "forza",
        "starfield",
    ];
    if game_keywords.iter().any(|k| n.contains(k))
        || p.contains("valve")
        || p.contains("riot games")
        || p.contains("epic games")
        || p.contains("ubisoft")
        || p.contains("electronic arts")
        || p.contains("rockstar games")
        || p.contains("cognosphere")
    {
        return AppCategory::Game;
    }

    let runtime_keywords = [
        "visual c++",
        "redistributable",
        ".net ",
        "directx",
        "vulkan",
        "openal",
        "physx",
        "webview2",
        "sdk",
        "driver",
    ];
    if runtime_keywords.iter().any(|k| n.contains(k)) {
        return AppCategory::Runtime;
    }

    AppCategory::App
}

pub fn list_installed_apps() -> Vec<InstalledApp> {
    let mut apps = Vec::new();

    #[cfg(target_os = "windows")]
    {
        apps.extend(scan_windows_registry_apps());
        apps.extend(scan_steam_games_windows());
        apps.extend(scan_epic_games_windows());
    }

    #[cfg(not(target_os = "windows"))]
    {
        apps.extend(scan_linux_desktop_apps());
        apps.extend(scan_steam_games_linux());
    }

    // Sort by name, then prefer entries with larger size_mb (e.g. Steam over empty Registry entry)
    apps.sort_by(|a, b| {
        a.name
            .to_lowercase()
            .cmp(&b.name.to_lowercase())
            .then_with(|| b.size_mb.cmp(&a.size_mb))
    });
    apps.dedup_by(|a, b| a.name.eq_ignore_ascii_case(&b.name));
    apps
}

#[cfg(target_os = "windows")]
fn scan_windows_registry_apps() -> Vec<InstalledApp> {
    let script = r#"
    Add-Type -AssemblyName System.Drawing
    $paths = @(
      'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
      'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
      'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
    )
    Get-ItemProperty $paths -ErrorAction SilentlyContinue |
      Where-Object { $_.DisplayName -and ($_.UninstallString -or $_.QuietUninstallString) } |
      ForEach-Object {
        $iconB64 = $null
        try {
          $rawIcon = $_.DisplayIcon
          if ($rawIcon) {
            $cleanPath = ($rawIcon -replace ',\s*-?\d+$', '').Trim().Trim('"')
            if ($cleanPath -and (Test-Path -LiteralPath $cleanPath -PathType Leaf)) {
              $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($cleanPath)
              if ($ico) {
                $bmp = $ico.ToBitmap()
                $ms = New-Object System.IO.MemoryStream
                $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
                $iconB64 = 'data:image/png;base64,' + [Convert]::ToBase64String($ms.ToArray())
                $ms.Dispose(); $bmp.Dispose(); $ico.Dispose()
              }
            }
          }
        } catch {}
        [PSCustomObject]@{
          DisplayName = $_.DisplayName
          Publisher = $_.Publisher
          DisplayVersion = $_.DisplayVersion
          EstimatedSize = $_.EstimatedSize
          UninstallString = if ($_.UninstallString) { $_.UninstallString } else { $_.QuietUninstallString }
          InstallLocation = $_.InstallLocation
          IconBase64 = $iconB64
        }
      } | ConvertTo-Json -Compress
    "#;

    let output = crate::hidden_command("powershell")
        .args(["-NoProfile", "-Command", script])
        .output();

    let mut result = Vec::new();
    if let Ok(out) = output {
        let raw = String::from_utf8_lossy(&out.stdout);
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
            let items = match val {
                serde_json::Value::Array(arr) => arr,
                obj @ serde_json::Value::Object(_) => vec![obj],
                _ => vec![],
            };
            for (idx, item) in items.into_iter().enumerate() {
                let name = item["DisplayName"].as_str().unwrap_or("").trim().to_string();
                if name.is_empty() {
                    continue;
                }
                let publisher = item["Publisher"].as_str().unwrap_or("Desconhecido").to_string();
                let version = item["DisplayVersion"].as_str().unwrap_or("—").to_string();
                let size_kb = item["EstimatedSize"].as_u64().unwrap_or(0);
                let uninstall_cmd = item["UninstallString"].as_str().unwrap_or("").to_string();
                let install_location = item["InstallLocation"].as_str().map(|s| s.to_string());
                let icon_base64 = item["IconBase64"].as_str().map(|s| s.to_string());
                let category = classify_app(&name, &publisher, "Windows");
                result.push(InstalledApp {
                    id: format!("win-{}", idx),
                    name,
                    publisher,
                    version,
                    size_mb: size_kb / 1024,
                    category,
                    source: "Windows".to_string(),
                    uninstall_cmd,
                    install_location,
                    icon_base64,
                });
            }
        }
    }
    result
}

#[cfg(target_os = "windows")]
fn scan_steam_games_windows() -> Vec<InstalledApp> {
    let steam_paths = [
        PathBuf::from("C:\\Program Files (x86)\\Steam\\steamapps"),
        PathBuf::from("C:\\Program Files\\Steam\\steamapps"),
    ];
    parse_steam_manifests(&steam_paths, true)
}

#[cfg(target_os = "windows")]
fn scan_epic_games_windows() -> Vec<InstalledApp> {
    let manifests_dir = PathBuf::from("C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests");
    let mut games = Vec::new();
    if let Ok(entries) = fs::read_dir(manifests_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.extension().and_then(|e| e.to_str()) == Some("item") {
                if let Ok(text) = fs::read_to_string(&p) {
                    if let Ok(json) = serde_json::from_str::<serde_json::Value>(&text) {
                        let name = json["DisplayName"].as_str().unwrap_or("").to_string();
                        let app_name = json["AppName"].as_str().unwrap_or("").to_string();
                        let size_bytes = json["InstallSize"].as_u64().unwrap_or(0);
                        let loc = json["InstallLocation"].as_str().map(|s| s.to_string());
                        if !name.is_empty() {
                            games.push(InstalledApp {
                                id: format!("epic-{}", app_name),
                                name,
                                publisher: "Epic Games".to_string(),
                                version: json["AppVersionString"].as_str().unwrap_or("—").to_string(),
                                size_mb: size_bytes / (1024 * 1024),
                                category: AppCategory::Game,
                                source: "Epic Games".to_string(),
                                uninstall_cmd: format!("com.epicgames.launcher://apps/{}?action=uninstall", app_name),
                                install_location: loc,
                                icon_base64: None,
                            });
                        }
                    }
                }
            }
        }
    }
    games
}

#[cfg(not(target_os = "windows"))]
fn scan_steam_games_linux() -> Vec<InstalledApp> {
    let mut paths = Vec::new();
    if let Some(home) = dirs::home_dir() {
        paths.push(home.join(".local/share/Steam/steamapps"));
        paths.push(home.join(".steam/steam/steamapps"));
    }
    parse_steam_manifests(&paths, false)
}

fn parse_steam_manifests(steamapps_dirs: &[PathBuf], is_windows: bool) -> Vec<InstalledApp> {
    let mut games = Vec::new();
    for dir in steamapps_dirs {
        if !dir.exists() {
            continue;
        }
        if let Ok(entries) = fs::read_dir(dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                let fname = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
                if fname.starts_with("appmanifest_") && fname.ends_with(".acf") {
                    if let Ok(content) = fs::read_to_string(&path) {
                        let appid = extract_vdf_field(&content, "appid").unwrap_or_default();
                        let name = extract_vdf_field(&content, "name").unwrap_or_default();
                        let size_bytes: u64 = extract_vdf_field(&content, "SizeOnDisk")
                            .and_then(|v| v.parse().ok())
                            .unwrap_or(0);
                        if !name.is_empty() && !name.contains("Steamworks Common Redistributables") {
                            let uninstall_cmd = if is_windows {
                                format!("steam://uninstall/{}", appid)
                            } else {
                                format!("xdg-open steam://uninstall/{}", appid)
                            };
                            games.push(InstalledApp {
                                id: format!("steam-{}", appid),
                                category: classify_app(&name, "Steam", "Steam"),
                                name,
                                publisher: "Steam".to_string(),
                                version: "Steam".to_string(),
                                size_mb: size_bytes / (1024 * 1024),
                                source: "Steam".to_string(),
                                uninstall_cmd,
                                install_location: Some(dir.join("common").to_string_lossy().to_string()),
                                icon_base64: None,
                            });
                        }
                    }
                }
            }
        }
    }
    games
}

fn extract_vdf_field(content: &str, key: &str) -> Option<String> {
    let pattern = format!("\"{}\"", key);
    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed.starts_with(&pattern) {
            let parts: Vec<&str> = trimmed.split('"').collect();
            if parts.len() >= 4 {
                return Some(parts[3].to_string());
            }
        }
    }
    None
}

#[cfg(not(target_os = "windows"))]
fn scan_linux_desktop_apps() -> Vec<InstalledApp> {
    let mut apps = Vec::new();
    let mut dirs_to_scan = vec![PathBuf::from("/usr/share/applications")];
    if let Some(data) = dirs::data_local_dir() {
        dirs_to_scan.push(data.join("applications"));
    }

    for dir in dirs_to_scan {
        if let Ok(entries) = fs::read_dir(dir) {
            for (idx, entry) in entries.flatten().enumerate() {
                let path = entry.path();
                if path.extension().and_then(|e| e.to_str()) != Some("desktop") {
                    continue;
                }
                if let Ok(content) = fs::read_to_string(&path) {
                    let mut name = String::new();
                    let mut categories = String::new();
                    let mut no_display = false;
                    let mut exec = String::new();

                    for line in content.lines() {
                        if line.starts_with("Name=") && name.is_empty() {
                            name = line.trim_start_matches("Name=").trim().to_string();
                        } else if line.starts_with("Categories=") {
                            categories = line.trim_start_matches("Categories=").to_lowercase();
                        } else if line.starts_with("NoDisplay=true") {
                            no_display = true;
                        } else if line.starts_with("Exec=") && exec.is_empty() {
                            exec = line.trim_start_matches("Exec=").to_string();
                        }
                    }

                    if no_display || name.is_empty() {
                        continue;
                    }

                    let cat = if categories.contains("game") {
                        AppCategory::Game
                    } else {
                        classify_app(&name, "Linux", "Desktop")
                    };

                    let pkg_name = path
                        .file_stem()
                        .map(|s| s.to_string_lossy().to_string())
                        .unwrap_or_else(|| format!("app-{}", idx));

                    apps.push(InstalledApp {
                        id: format!("linux-{}", pkg_name),
                        name,
                        publisher: "Sistema Linux".to_string(),
                        version: "—".to_string(),
                        size_mb: 0,
                        category: cat,
                        source: "Linux (.desktop)".to_string(),
                        uninstall_cmd: format!("dpkg -S {} || echo 'Gerenciado pelo pacote do sistema'", path.display()),
                        install_location: Some(path.to_string_lossy().to_string()),
                        icon_base64: None,
                    });
                }
            }
        }
    }
    apps
}

pub fn run_uninstall(uninstall_cmd: &str) -> UninstallResult {
    if uninstall_cmd.trim().is_empty() {
        return UninstallResult {
            success: false,
            message: "Comando de desinstalação não disponível para este item.".to_string(),
        };
    }

    #[cfg(target_os = "windows")]
    {
        let trimmed = uninstall_cmd.trim();
        let lower = trimmed.to_lowercase();

        // Build PowerShell script safely using environment variable to avoid quoting bugs
        let ps_script = if lower.starts_with("steam://") || lower.starts_with("com.epicgames.launcher://") {
            "Start-Process -FilePath $env:VR_UNINSTALL_CMD"
        } else if lower.contains("msiexec") {
            r#"
            if ($env:VR_UNINSTALL_CMD -match '\{[0-9A-Fa-f\-]+\}') {
                $guid = $Matches[0]
                Start-Process -FilePath 'msiexec.exe' -ArgumentList "/x $guid" -Verb RunAs
            } else {
                Start-Process -FilePath 'cmd.exe' -ArgumentList "/c $($env:VR_UNINSTALL_CMD)" -Verb RunAs
            }
            "#
        } else {
            r#"
            $raw = $env:VR_UNINSTALL_CMD.Trim()
            $exe = $raw
            $args = ''
            if ($raw.StartsWith('"')) {
                $end = $raw.IndexOf('"', 1)
                if ($end -gt 1) {
                    $exe = $raw.Substring(1, $end - 1)
                    $args = $raw.Substring($end + 1).Trim()
                }
            } elseif ($raw -match '^(.+?\.exe)\s*(.*)$') {
                $exe = $Matches[1]
                $args = $Matches[2].Trim()
            } elseif ($raw -match '^(\S+)\s+(.*)$') {
                $exe = $Matches[1]
                $args = $Matches[2].Trim()
            }
            try {
                if ($args) {
                    Start-Process -FilePath $exe -ArgumentList $args -Verb RunAs -ErrorAction Stop
                } else {
                    Start-Process -FilePath $exe -Verb RunAs -ErrorAction Stop
                }
            } catch {
                if ($args) {
                    Start-Process -FilePath $exe -ArgumentList $args -ErrorAction Stop
                } else {
                    Start-Process -FilePath $exe -ErrorAction Stop
                }
            }
            "#
        };

        let out = crate::hidden_command("powershell")
            .env("VR_UNINSTALL_CMD", trimmed)
            .args(["-NoProfile", "-Command", ps_script])
            .output();

        match out {
            Ok(res) if res.status.success() => UninstallResult {
                success: true,
                message: "Desinstalador iniciado! Siga as instruções na tela do programa.".to_string(),
            },
            Ok(res) => {
                let err = String::from_utf8_lossy(&res.stderr).trim().to_string();
                UninstallResult {
                    success: false,
                    message: if err.is_empty() {
                        "Não foi possível iniciar o desinstalador (permissão negada ou cancelado).".to_string()
                    } else {
                        format!("Erro ao iniciar desinstalador: {}", err)
                    },
                }
            }
            Err(e) => UninstallResult {
                success: false,
                message: format!("Erro ao iniciar desinstalador: {}", e),
            },
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        if uninstall_cmd.starts_with("xdg-open ") {
            let url = uninstall_cmd.trim_start_matches("xdg-open ");
            match Command::new("xdg-open").arg(url).spawn() {
                Ok(_) => UninstallResult {
                    success: true,
                    message: "Solicitação de desinstalação enviada para o launcher.".to_string(),
                },
                Err(e) => UninstallResult {
                    success: false,
                    message: format!("Falha ao abrir launcher: {}", e),
                },
            }
        } else {
            UninstallResult {
                success: false,
                message: format!(
                    "No Linux, remova pacotes do sistema via gerenciador (apt/flatpak): {}",
                    uninstall_cmd
                ),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_games_and_runtimes() {
        assert_eq!(classify_app("Counter-Strike 2", "Valve", "Steam"), AppCategory::Game);
        assert_eq!(
            classify_app("Microsoft Visual C++ 2015-2022 Redistributable", "Microsoft", "Windows"),
            AppCategory::Runtime
        );
        assert_eq!(classify_app("Discord", "Discord Inc.", "Windows"), AppCategory::App);
    }
}
