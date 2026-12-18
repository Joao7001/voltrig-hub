#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use pc_optimizer_core::{apps, cleaner, drivers, memory, sensors};

#[tauri::command]
fn scan_junk() -> Vec<cleaner::JunkCategory> {
    cleaner::scan_junk_categories()
}

#[tauri::command]
fn clean_junk_paths(paths: Vec<String>) -> cleaner::CleanResult {
    cleaner::clean_paths(paths)
}

#[tauri::command]
fn scan_large_files(root_path: Option<String>, min_size_mb: u64) -> Vec<cleaner::LargeFileEntry> {
    cleaner::scan_large_files(root_path, min_size_mb, 80)
}

#[tauri::command]
fn list_installed_apps() -> Vec<apps::InstalledApp> {
    apps::list_installed_apps()
}

#[tauri::command]
fn uninstall_app(uninstall_cmd: String) -> apps::UninstallResult {
    apps::run_uninstall(&uninstall_cmd)
}

#[tauri::command]
fn list_drivers() -> Vec<drivers::DriverInfo> {
    drivers::list_drivers()
}

#[tauri::command]
fn trigger_driver_update() -> drivers::DriverUpdateResult {
    drivers::trigger_system_driver_update()
}

#[tauri::command]
fn get_memory_overview() -> memory::MemoryOverview {
    memory::get_memory_overview(25)
}

#[tauri::command]
fn optimize_memory() -> memory::MemoryOptimizeResult {
    memory::optimize_memory()
}

#[tauri::command]
fn kill_process(pid: u32) -> Result<String, String> {
    memory::kill_process_safe(pid)
}

#[tauri::command]
fn get_hardware_telemetry() -> sensors::HardwareTelemetry {
    sensors::get_hardware_telemetry()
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
            get_memory_overview,
            optimize_memory,
            kill_process,
            get_hardware_telemetry,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
