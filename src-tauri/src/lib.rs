use std::path::PathBuf;
use tauri::Manager;

#[derive(serde::Serialize)]
struct FfmpegStatus {
    available: bool,
    path: Option<String>,
    source: &'static str,
}

fn find_ffmpeg_on_path() -> Option<PathBuf> {
    let path_var = std::env::var_os("PATH")?;
    let exe_name = if cfg!(windows) { "ffmpeg.exe" } else { "ffmpeg" };
    for dir in std::env::split_paths(&path_var) {
        let candidate = dir.join(exe_name);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}

#[tauri::command]
fn check_ffmpeg(app: tauri::AppHandle) -> FfmpegStatus {
    let bundled = app
        .path()
        .resource_dir()
        .ok()
        .map(|d| {
            if cfg!(windows) {
                d.join("binaries").join("ffmpeg.exe")
            } else {
                d.join("binaries").join("ffmpeg")
            }
        });

    if let Some(p) = bundled {
        if p.is_file() {
            return FfmpegStatus {
                available: true,
                path: Some(p.to_string_lossy().to_string()),
                source: "bundled",
            };
        }
    }

    if let Some(p) = find_ffmpeg_on_path() {
        return FfmpegStatus {
            available: true,
            path: Some(p.to_string_lossy().to_string()),
            source: "system",
        };
    }

    FfmpegStatus {
        available: false,
        path: None,
        source: "none",
    }
}

#[tauri::command]
fn app_version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![check_ffmpeg, app_version])
        .setup(|app| {
            #[cfg(debug_assertions)]
            {
                if let Some(window) = app.get_webview_window("main") {
                    window.open_devtools();
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

// Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
// Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
// Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
