use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JunkCategory {
    pub id: String,
    pub name: String,
    pub description: String,
    pub path: String,
    pub size_bytes: u64,
    pub file_count: u64,
    pub safe_by_default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CleanResult {
    pub deleted_files: u64,
    pub freed_bytes: u64,
    pub errors: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LargeFileEntry {
    pub path: String,
    pub name: String,
    pub size_bytes: u64,
    pub is_dir: bool,
    pub extension: String,
}

pub fn is_protected_path(path: &Path) -> bool {
    let s = path.to_string_lossy().to_lowercase();
    #[cfg(target_os = "windows")]
    {
        let protected = [
            "c:\\windows\\system32",
            "c:\\windows\\syswow64",
            "c:\\windows\\winsxs",
            "c:\\program files",
            "c:\\program files (x86)",
            "c:\\boot",
            "c:\\recovery",
        ];
        if s == "c:\\" || s == "c:\\windows" {
            return true;
        }
        return protected.iter().any(|p| s == *p || (s.starts_with(p) && !s.contains("\\temp")));
    }
    #[cfg(not(target_os = "windows"))]
    {
        let protected = [
            "/",
            "/bin",
            "/boot",
            "/dev",
            "/etc",
            "/lib",
            "/lib64",
            "/proc",
            "/root",
            "/sbin",
            "/sys",
            "/usr",
        ];
        return protected
            .iter()
            .any(|p| s == *p || (*p != "/" && s.starts_with(&format!("{}/", p))));
    }
}

fn dir_stats(path: &Path, max_depth: usize) -> (u64, u64) {
    if !path.exists() {
        return (0, 0);
    }
    let mut size: u64 = 0;
    let mut count: u64 = 0;
    for entry in WalkDir::new(path)
        .max_depth(max_depth)
        .follow_links(false)
        .into_iter()
        .flatten()
    {
        if entry.file_type().is_file() {
            if let Ok(meta) = entry.metadata() {
                size = size.saturating_add(meta.len());
                count += 1;
            }
        }
    }
    (size, count)
}

pub fn scan_junk_categories() -> Vec<JunkCategory> {
    let mut candidates: Vec<(&str, &str, &str, PathBuf, bool)> = Vec::new();

    // System Temp
    let sys_temp = std::env::temp_dir();
    candidates.push((
        "user_temp",
        "Arquivos Temporários do Usuário",
        "Arquivos temporários de aplicativos e instaladores que não são mais necessários.",
        sys_temp,
        true,
    ));

    #[cfg(target_os = "windows")]
    {
        candidates.push((
            "win_temp",
            "Temporários do Windows",
            "Logs e arquivos temporários em C:\\Windows\\Temp.",
            PathBuf::from("C:\\Windows\\Temp"),
            true,
        ));
        candidates.push((
            "win_update_cache",
            "Cache do Windows Update",
            "Instaladores antigos baixados pelo Windows Update.",
            PathBuf::from("C:\\Windows\\SoftwareDistribution\\Download"),
            true,
        ));
        candidates.push((
            "win_prefetch",
            "Prefetch & Crash Dumps",
            "Relatórios de falhas e arquivos de diagnóstico antigos.",
            PathBuf::from("C:\\Windows\\Minidump"),
            true,
        ));
        if let Some(local) = dirs::data_local_dir() {
            candidates.push((
                "chrome_cache",
                "Cache do Google Chrome",
                "Imagens e scripts em cache do navegador (não apaga senhas nem histórico).",
                local.join("Google\\Chrome\\User Data\\Default\\Cache"),
                true,
            ));
            candidates.push((
                "edge_cache",
                "Cache do Microsoft Edge",
                "Arquivos temporários de navegação do Edge.",
                local.join("Microsoft\\Edge\\User Data\\Default\\Cache"),
                true,
            ));
            candidates.push((
                "thumb_cache",
                "Cache de Miniaturas",
                "Miniaturas de imagens e vídeos reconstruídas automaticamente.",
                local.join("Microsoft\\Windows\\Explorer"),
                false,
            ));
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        if let Some(cache) = dirs::cache_dir() {
            candidates.push((
                "user_cache",
                "Cache de Aplicativos (~/.cache)",
                "Caches de aplicativos e navegadores que podem ser recriados automaticamente.",
                cache.clone(),
                true,
            ));
            candidates.push((
                "chrome_cache",
                "Cache do Google Chrome / Chromium",
                "Arquivos temporários de navegação (não apaga senhas nem favoritos).",
                cache.join("google-chrome/Default/Cache"),
                true,
            ));
            candidates.push((
                "thumbnails",
                "Cache de Miniaturas",
                "Miniaturas de imagens geradas pelo gerenciador de arquivos.",
                cache.join("thumbnails"),
                true,
            ));
        }
        if let Some(data) = dirs::data_local_dir() {
            candidates.push((
                "trash",
                "Lixeira do Usuário",
                "Arquivos já enviados para a lixeira aguardando exclusão definitiva.",
                data.join("Trash/files"),
                false,
            ));
        }
    }

    candidates
        .into_iter()
        .map(|(id, name, desc, path, safe)| {
            let (size_bytes, file_count) = dir_stats(&path, 5);
            JunkCategory {
                id: id.to_string(),
                name: name.to_string(),
                description: desc.to_string(),
                path: path.to_string_lossy().to_string(),
                size_bytes,
                file_count,
                safe_by_default: safe,
            }
        })
        .collect()
}

pub fn clean_paths(paths: Vec<String>) -> CleanResult {
    let mut deleted_files: u64 = 0;
    let mut freed_bytes: u64 = 0;
    let mut errors = Vec::new();

    for raw in paths {
        let target = PathBuf::from(&raw);
        if !target.exists() {
            continue;
        }
        if is_protected_path(&target) {
            errors.push(format!("Bloqueado por segurança: {}", raw));
            continue;
        }

        if target.is_file() {
            let len = target.metadata().map(|m| m.len()).unwrap_or(0);
            match fs::remove_file(&target) {
                Ok(_) => {
                    deleted_files += 1;
                    freed_bytes += len;
                }
                Err(e) => errors.push(format!("{}: {}", raw, e)),
            }
        } else if target.is_dir() {
            // Clear contents inside the directory, keeping the root cache/temp folder intact
            if let Ok(entries) = fs::read_dir(&target) {
                for entry in entries.flatten() {
                    let p = entry.path();
                    if is_protected_path(&p) {
                        continue;
                    }
                    if p.is_file() {
                        let len = p.metadata().map(|m| m.len()).unwrap_or(0);
                        if fs::remove_file(&p).is_ok() {
                            deleted_files += 1;
                            freed_bytes += len;
                        }
                    } else if p.is_dir() {
                        let (sub_size, sub_cnt) = dir_stats(&p, 6);
                        if fs::remove_dir_all(&p).is_ok() {
                            deleted_files += sub_cnt.max(1);
                            freed_bytes += sub_size;
                        }
                    }
                }
            }
        }
    }

    CleanResult {
        deleted_files,
        freed_bytes,
        errors,
    }
}

pub fn scan_large_files(root_path: Option<String>, min_size_mb: u64, limit: usize) -> Vec<LargeFileEntry> {
    let base = root_path
        .map(PathBuf::from)
        .filter(|p| p.exists())
        .or_else(dirs::home_dir)
        .unwrap_or_else(|| PathBuf::from("."));

    let min_bytes = min_size_mb.saturating_mul(1024 * 1024);
    let mut results = Vec::new();

    for entry in WalkDir::new(&base)
        .max_depth(4)
        .follow_links(false)
        .into_iter()
        .flatten()
    {
        if entry.file_type().is_file() {
            if let Ok(meta) = entry.metadata() {
                let len = meta.len();
                if len >= min_bytes {
                    let p = entry.path();
                    let name = p
                        .file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_default();
                    let ext = p
                        .extension()
                        .map(|e| e.to_string_lossy().to_lowercase())
                        .unwrap_or_default();
                    results.push(LargeFileEntry {
                        path: p.to_string_lossy().to_string(),
                        name,
                        size_bytes: len,
                        is_dir: false,
                        extension: ext,
                    });
                }
            }
        }
    }

    results.sort_by(|a, b| b.size_bytes.cmp(&a.size_bytes));
    results.truncate(limit);
    results
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn protected_paths_are_blocked() {
        #[cfg(not(target_os = "windows"))]
        {
            assert!(is_protected_path(Path::new("/")));
            assert!(is_protected_path(Path::new("/usr/bin")));
            assert!(is_protected_path(Path::new("/etc/passwd")));
            assert!(!is_protected_path(Path::new("/tmp/some-test-file")));
        }
    }

    #[test]
    fn junk_scan_returns_categories() {
        let cats = scan_junk_categories();
        assert!(!cats.is_empty());
    }
}
