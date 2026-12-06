# Changelog

## 1.2.0 · Internal Windows x64 build · 2 December 2026

- Add region captures to the right or below the current canvas. Move, resize, duplicate, reorder or remove individual image layers. Save editable layers to History or export the combined image.
- Offline OCR detects isolated lines, enlarges small single lines and adjusts for dark panels. The OCR dialog also offers single-line and scattered-label recognition.

## 1.1.1 · Internal Windows x64 release · 1 December 2026

- Region selection presents the dimmed desktop, bright selection and controls together. Dragging and resizing a large region now repaints the changed edges and newly exposed area.

## 1.1.0 · Internal Windows x64 release · 29 November 2026

- Select **OCR** in the editor to extract Thai and English text on-device. Review and edit the result before copying it. The recognizer reads the same crop and visible annotations as image export.

## 1.0.1 · Internal Windows x64 patch · 27 November 2026

- Global shortcuts and tray capture actions now hide an open dashboard before capturing the screen. Cancelling or closing the editor returns to the dashboard if it was visible when capture started.

## 1.0.0 · Internal Windows x64 release · 27 November 2026

- Closing the editor waits for storage preferences and the capture when Auto Save is enabled. A failed read or write leaves the editor open for a retry or explicit discard.
- Save as writes and flushes a temporary file in the destination folder before replacing an existing file. Direct and automatic exports preserve an existing file on a naming collision.
- Reopening an editable History project restores its name. **Save copy to History** keeps the edited version as a separate project.

## 0.2.5 preview

- Type and edit annotation text directly on the image. Font size can be cleared and retyped, then applied with Enter or by leaving the field.
- Consolidated image export into one primary Save button. When an export folder is configured, its format menu also offers Save as.
- Grouped Cancel and Delete all together in the Clear History confirmation.

## 0.2.4 preview

- Kept Capture, History and Settings in fixed positions and identified the active page. History explains how to save the first project and refreshes after a project is kept.
- Added a Windows folder picker in Image export. Users can type or browse and then save their preferences. Save as can open even when a previously configured starting folder is unavailable.
- Exposed Ctrl+C on the wide editor, distinguished the pointer and redaction icons, and allowed configuring text styles before placing text.

## 0.2.3 preview

- Opened the editor at a wider size and styled dropdowns, text fields, and keyboard focus for both themes.
- Added hand and typing cursor annotations. Presets now belong to a tool, with earlier presets available for reuse.

## 0.2.2 preview

- Organized Settings into History, Image export, and Startup cards. Added a permanent Project name label and a close control for the preset panel.

## 0.2.1 preview

- Persisted region adjustment across the dashboard, keyboard shortcut, and tray. Added a hint explaining when the editor opens.
- Replaced the native preset dropdown with a themed list and color swatches. Separated editing controls from the project bar and added the version to the main window titles.

- Widened Project name and moved preset management into a floating panel with visible selection, apply, and delete.

- Split History and Settings, added annotated previews and optional 1-, 7-, and 30-day expiration, removed capture delay, and added editable mouse pointers.

- Made Shortcuts focus and highlight the keyboard shortcut settings. Clarified what History stores.

- Prevented the dashboard's Windows hide animation from appearing in captures started from the dashboard.

- Moved annotation tools to a left rail and undo, redo and zoom above the canvas.
- Enabled Ctrl+C across the Annotation Editor after the image loads, while preserving text copy in editable fields.
- Restored the most recently chosen annotation tool when the editor reopens.

## 0.2.0 — Windows preview

- Added visible-window capture, delayed capture, optional region adjustment, and a pixel magnifier.
- Added selectable annotations, Thai and English multiline text, layer controls, crop, zoom, editor shortcuts, and undo/redo for document changes.
- Added local PNG, JPG and WebP export, optional Auto Save, editable project retention and search, image import, named annotation presets, and a pinned preview.
- Added the Window and History shortcuts and an opt-in Start with Windows setting. Existing shortcut settings carry forward.

## 0.1.2 — 26 November 2026

- Open the dashboard at 920 × 740 logical pixels, bounded by the monitor work area. Compact layouts fit both shortcut conflicts and the expanded recorder.
- Show a concise registration error and let the user recover an unavailable shortcut in one click. Retry the saved chord first and persist an alternative only after Windows accepts it.

## 0.1.1 — 26 November 2026

- Added a capture illustration and shortcut settings link to the dashboard.
- Replaced text shortcut editing with direct keyboard recording and keycaps, preserving validation and focus restoration.
- Increased dimming outside the active selection and opened the quick editor on mouse release.
- Added native-resolution pen, rectangle, arrow, undo, redo, and clipboard export in the quick editor.
- Made the dashboard fit its default and minimum window sizes without a scrollbar. Expanded settings can still scroll.

## 0.1.0 — Phase 0 prototype

- Established the Tauri 2, React, TypeScript, Vite, Tailwind CSS, and Rust project.
- Added tray and single-instance lifecycle, persistent configurable shortcuts, and Windows registration feedback.
- Added native screenshot-backed multi-monitor region selection, full desktop capture, cancellation, and clipboard export at physical resolution.
- Added desktop smoke checks, opt-in timing diagnostics, and an NSIS packaging configuration.
