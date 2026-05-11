// Prevents additional console window on Windows in release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    sound_editor_lib::run()
}

// Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
// Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
// Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
