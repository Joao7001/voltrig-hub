#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use pc_optimizer_core::{apps, cleaner, drivers, memory, sensors};

#[tauri::command]
async fn scan_junk() -> Result<Vec<cleaner::JunkCategory>, String> {
    tauri::async_runtime::spawn_blocking(cleaner::scan_junk_categories)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn clean_junk_paths(paths: Vec<String>) -> Result<cleaner::CleanResult, String> {
    tauri::async_runtime::spawn_blocking(move || cleaner::clean_paths(paths))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_large_files(
    root_path: Option<String>,
    min_size_mb: u64,
) -> Result<Vec<cleaner::LargeFileEntry>, String> {
    tauri::async_runtime::spawn_blocking(move || cleaner::scan_large_files(root_path, min_size_mb, 80))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn list_installed_apps() -> Result<Vec<apps::InstalledApp>, String> {
    tauri::async_runtime::spawn_blocking(apps::list_installed_apps)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn uninstall_app(uninstall_cmd: String) -> Result<apps::UninstallResult, String> {
    tauri::async_runtime::spawn_blocking(move || apps::run_uninstall(&uninstall_cmd))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn list_drivers() -> Result<Vec<drivers::DriverInfo>, String> {
    tauri::async_runtime::spawn_blocking(drivers::list_drivers)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn trigger_driver_update() -> Result<drivers::DriverUpdateResult, String> {
    tauri::async_runtime::spawn_blocking(drivers::trigger_system_driver_update)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_pending_updates() -> Result<Vec<drivers::PendingUpdate>, String> {
    tauri::async_runtime::spawn_blocking(drivers::check_pending_updates)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn install_single_update(id: String, source: String) -> Result<drivers::DriverUpdateResult, String> {
    tauri::async_runtime::spawn_blocking(move || drivers::install_single_update(&id, &source))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn install_all_driver_updates() -> Result<drivers::DriverUpdateResult, String> {
    tauri::async_runtime::spawn_blocking(drivers::install_all_driver_updates)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_memory_overview() -> Result<memory::MemoryOverview, String> {
    tauri::async_runtime::spawn_blocking(|| memory::get_memory_overview(25))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn optimize_memory() -> Result<memory::MemoryOptimizeResult, String> {
    tauri::async_runtime::spawn_blocking(memory::optimize_memory)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn kill_process(pid: u32) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || memory::kill_process_safe(pid))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn get_hardware_telemetry() -> Result<sensors::HardwareTelemetry, String> {
    tauri::async_runtime::spawn_blocking(sensors::get_hardware_telemetry)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_network_ping() -> Result<Option<u64>, String> {
    tauri::async_runtime::spawn_blocking(sensors::get_network_ping)
        .await
        .map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            scan_junk,
            clean_junk_paths,
            scan_large_files,
            list_installed_apps,
            uninstall_app,
            list_drivers,
            trigger_driver_update,
            check_pending_updates,
            install_single_update,
            install_all_driver_updates,
            get_memory_overview,
            optimize_memory,
            kill_process,
            get_hardware_telemetry,
            get_network_ping,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
