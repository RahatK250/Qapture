# Technical decisions

## Multi-image projects and OCR layout · 2 December 2026

The editor temporarily reserves the capture session, hides its HWND, flushes DWM and runs the existing physical-pixel selector on a worker thread. Cancellation and capture errors return to the editor. Added images share immutable raster references across undo states. The canvas and the packed originals each have a 64 Mi-pixel budget. A new edit can discard older undo states when their additional rasters exceed that budget.

Editable multi-image projects use the QAP1 envelope. The RGBA payload contains the original base and each referenced raster once. The document records dimensions, asset indices and layer order. Reopening and thumbnails use the same decoder. Explicit History saves retain original pixels. Image export, OCR and copy render the visible layers and crop over a white multi-image canvas.

OCR inspects a bounded luminance sample of the flattened image. A predominantly uniform background and one occupied text band select single-line recognition. Otherwise Auto keeps the existing block recognizer. Users can request sparse segmentation for separated UI labels. The original capture stays in memory and preprocessing only affects the OCR input.

## Region selection painting

The native overlay uses the Win32 composited window style so each paint presents the completed selection and controls. When selection geometry changes, keep the shared bright interior valid and invalidate the surrounding strips and resize handles. Invalidate the dimensions panel when its displayed dimensions change and both magnifier locations when the lens moves. Windows combines pending invalidations until WM_PAINT. The capture worker retains the original pixels for the editor.

## Offline text recognition

Run the packaged Tesseract LSTM core in a disposable Web Worker. The editor document loads the core and both language models from the app origin and passes them to the worker in memory. This also works with the WebView2 app protocol. Recognition receives the rendered export crop, including annotations and solid redactions. Closing the dialog releases the worker and its text. The editor-only text copy command uses the same Windows clipboard privacy marker as image copy.

## File publication and close ordering

Use a uniquely created temporary file on the destination volume, flush its contents, then persist it with overwrite permission for an explicit Save as. Generated filenames use no-clobber publication. Editor close reads current storage preferences, shares an in-flight preference read, and waits for the original image and restored marks before Auto Save. Failure keeps the window open with retry through Close or an explicit discard action.

## Inline text editing

Use a native textarea positioned in the stage using the mark bounds and the editor zoom. Preserve marking and export through the Canvas renderer. An edit commits once to the existing document history, with provisional text held in the input. Saving or closing consumes the current text first. Older editable project files use their existing text geometry and style.

## Tauri shell and native capture surface

Keep Tauri 2 with React, TypeScript, Vite and Rust. A native monitor-aware overlay displays the captured frame directly on the capture worker. This avoids encoding the desktop and transferring it through WebView2 before selection. Close the dashboard's WebView when the user dismisses it to reduce tray memory. Create another WebView when the user reopens the dashboard. The preliminary hidden-WebView implementation measured 375 MiB of combined working set on the test workstation.

## Capture backend options

| Backend | Strengths | Costs and limits |
| --- | --- | --- |
| GDI BitBlt with CAPTUREBLT | Direct CPU bitmap from the composed desktop and a practical first-frame path for small screenshots. Layered windows can be included. | CPU copies, limited color handling, and variable behavior with protected surfaces, GPU overlays, or remote desktops. |
| Windows Graphics Capture | WinRT capture of a monitor or window. Monitor interop entry point begins with Windows 10 version 1903. | Per-target frame sessions, D3D11 readback, startup timing, and capture border policy need measurement. |
| DXGI Desktop Duplication | GPU frames per output and dirty/move metadata, a good fit for continuous capture. | Multiple adapters and outputs require coordination. First-frame waits, rotation, access loss, and staging/readback add work. |

Select GDI for Phase 0 so a tray-resident app can capture on demand with no GPU frame subscription. The WGC and DXGI evaluations were documentation reviews. Start a comparative prototype with a representative fixture if capture accuracy, HDR, or reliability fails on target hardware. [GDI BitBlt](https://learn.microsoft.com/en-us/windows/win32/api/wingdi/nf-wingdi-bitblt) · [Windows Graphics Capture](https://learn.microsoft.com/en-us/windows/apps/develop/media-authoring-processing/screen-capture) · [Win32 capture interop](https://learn.microsoft.com/en-us/windows/win32/api/windows.graphics.capture.interop/nn-windows-graphics-capture-interop-igraphicscaptureiteminterop) · [Desktop Duplication](https://learn.microsoft.com/en-us/windows/win32/direct3ddxgi/desktop-dup-api)

## Clipboard formats

Use the Windows device-independent bitmap format to provide native-size pixels and common paste compatibility. Mark the result for exclusion from built-in Windows clipboard history and cloud sync. [Windows clipboard formats](https://learn.microsoft.com/en-us/windows/win32/dataxchg/clipboard-formats)

## Dashboard shortcut editing

Keep shortcut editing within the dashboard with a focusable key recorder. While the focused dashboard is recording, Qapture routes its own registered hotkeys into the recorder. Native validation and persistence remain in the shortcut service.

Open a 920 × 740 logical-pixel dashboard constrained by the monitor work area. Use a shorter banner in short windows and collapse the banner while editing at the minimum height. Reserve space for conflict actions. Keep the content pane accessible when magnification or exceptional content exceeds the available space.

Preserve saved shortcuts on startup conflicts. User-initiated recovery retries the saved combination first, skips the other action's binding and tries alternatives only on an actual registration conflict. The Windows plugin exposes this native error as text. Keep that classification in the Rust service. Commit a replacement only after registration and settings persistence succeed.

## Selection and quick editor

Store region adjustment with local preferences. The native capture coordinator reads the saved setting for all region triggers so closing or recreating the dashboard cannot change selection behavior.

Identify presets by tool and name. Older presets have no tool metadata, so keep them available in an earlier-presets group and let users save a copy for the active tool.

Every screen capture checks the dashboard's native window state after acquiring the capture session. A visible, non-minimized dashboard has its DWM transitions disabled and is hidden before the worker flushes the compositor and samples the desktop. Only a dashboard hidden for this capture is restored on cancellation, error, full-desktop copy or editor close. The same rule applies to buttons, global shortcuts and tray actions.

Paint the backdrop from a pre-dimmed GDI bitmap and paint the selection from the original snapshot. This gives the same dimming across monitors and keeps the selected pixels unchanged. Crop on pointer release and pass only the crop through Tauri's binary IPC to an editor-only capability. Use a second Canvas 2D layer for vector marks and keep the original pixels separately. Reuse the native Windows clipboard path for the composited image.

## Editable documents and export

Represent marks with IDs, source-image coordinates, and properties. Store immutable document changes for undo and redo. The visible canvas composites onto a separate bitmap. Copy, file export, and pin render a flattened result at native resolution. The UI owns selection and crop outlines, so those overlays stay out of the export. Solid fills write opaque pixels across integer pixel bounds.

The editor window handles Ctrl+C after the image loads, including when focus is outside the canvas. Editable fields and IME composition retain normal text keyboard behavior. The shortcut and Copy image button use the same native export path.

Window capture selects a visible rectangle in the same frozen desktop snapshot using the Windows z-order. The capture session keeps a lease during capture, selection and editing. The standard region path still opens the editor on mouse release. The adjustment option adds move, resize and confirmation to the native overlay.

Export PNG, JPG or WebP using WebView2 encoding and pass final bytes to scoped Rust commands. Use a dedicated Windows COM thread for the native save picker. Configured-folder exports write to unique temporary files and then rename them. Retained Qapture projects are opt-in local files with a JSON annotation header and the original pixel packet. The History UI exposes clearing and warns that editable files contain original pixels.

## Alternative stack

If measured WebView2 overhead or window lifecycle behavior blocks agreed targets, compare C# with WPF and Win32 interop using the same fixture. WPF could replace the dashboard and editor host and would still need native capture, DPI, and clipboard integration. Switching the primary stack requires Product Owner approval.

History previews are composed in local memory from the saved project, including annotations and crop. Existing project files keep their format. Expiration is opt-in, uses the project creation timestamp, and targets valid Qapture project files only.

## 0.2.4 navigation and local output

The editable project writer emits a payload-free event to the dashboard after a successful write. A mounted History view subscribes before fetching its initial list and ignores superseded reads. Thumbnails stay on demand. The folder picker uses the existing Windows Shell COM dependency on a dedicated STA thread, owned by the dashboard. Selecting a directory edits the Settings draft. Saving the draft persists the path. The new command is scoped to the dashboard capability.
