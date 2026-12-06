use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{AppHandle, Manager, WebviewWindow, WebviewWindowBuilder};
use windows_sys::Win32::Graphics::Dwm::{DWMWA_TRANSITIONS_FORCEDISABLED, DwmSetWindowAttribute};

use crate::session::{self, Phase, Sessions};

pub fn hide_for_capture(app: &AppHandle) -> Result<Option<WebviewWindow>, String> {
    let Some(window) = app.get_webview_window("main") else {
        return Ok(None);
    };
    if !window.is_visible().map_err(|error| error.to_string())?
        || window.is_minimized().map_err(|error| error.to_string())?
    {
        return Ok(None);
    }
    hide_capture_window(&window)?;
    Ok(Some(window))
}

pub fn hide_capture_window(window: &WebviewWindow) -> Result<(), String> {
    let hwnd = window.hwnd().map_err(|error| error.to_string())?;
    let disabled = 1_i32;
    // A hidden HWND can still appear in BitBlt while DWM animates it out.
    let result = unsafe {
        DwmSetWindowAttribute(
            hwnd.0 as _,
            DWMWA_TRANSITIONS_FORCEDISABLED as u32,
            (&disabled as *const i32).cast(),
            size_of::<i32>() as u32,
        )
    };
    if result < 0 {
        return Err(format!(
            "Could not disable window transitions (HRESULT {result:#x})."
        ));
    }
    window.hide().map_err(|error| error.to_string())?;
    // The visibility query runs after the queued hide on the window thread.
    match window.is_visible() {
        Ok(false) => Ok(()),
        Ok(true) => Err("The Qapture window is still visible.".into()),
        Err(error) => {
            let _ = window.show();
            Err(error.to_string())
        }
    }
}

#[derive(Default)]
pub struct HistoryRequest(AtomicBool);

impl HistoryRequest {
    pub fn take(&self) -> bool {
        self.0.swap(false, Ordering::AcqRel)
    }
}

pub fn request_history(app: &AppHandle) {
    app.state::<HistoryRequest>()
        .0
        .store(true, Ordering::Release);
    request(app);
}

pub fn show(app: &AppHandle) -> tauri::Result<()> {
    match app.state::<Sessions>().phase() {
        Phase::Idle => {}
        Phase::Editing => {
            if let Some(window) = app.get_webview_window("editor") {
                window.unminimize()?;
                window.show()?;
                let _ = window.set_focus();
            }
            return Ok(());
        }
        _ => return Ok(()),
    }
    let window = if let Some(window) = app.get_webview_window("main") {
        window
    } else {
        let config = &app.config().app.windows[0];
        WebviewWindowBuilder::from_config(app, config)?.build()?
    };
    window.unminimize()?;
    window.show()?;
    let _ = window.set_focus();
    session::notify(app);
    Ok(())
}

pub fn request(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Err(error) = show(&app) {
            eprintln!("Could not open the Qapture dashboard: {error}");
        }
    });
}
