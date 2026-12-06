# Qapture

**Capture. Create. Share.**

Qapture is a local-first Windows capture and markup app. Its quick editor lets you mark up a selected region and copy it at native resolution.

## Install or update

The 1.2.0 Windows x64 package is prepared for internal team distribution. Build and validation details are in [project status](docs/PROJECT-STATUS.md).

Run the x64 NSIS installer for the new version. To update an existing installation, choose **Quit Qapture** in the tray before running the installer, and select the option to keep the existing installation if prompted. The installer and a standalone executable are listed in [project status](docs/PROJECT-STATUS.md).

## Use Qapture

To combine screenshots, choose **To the right** or **Below** beside **Add capture** in the editor, then select another region. Escape cancels that selection. Each addition is a separate image layer. Use **Select** to move it or drag its lower-right corner to resize it. **Ctrl+C** copies the visible composition and **Save to History** keeps the layers editable. If an export crop is active, use **Reset crop** before adding another image.

For text extraction, capture a region or import an image, then click **OCR** beside Undo in the editor. Thai and English recognition models come with the app and work offline. Automatic layout detects isolated lines. For a form or dashboard with labels in several places, try **Text layout → Scattered labels**. Check the recognized text, correct any characters, then choose **Copy text**. Escape returns to the image.

1. Run `Qapture.exe`. Closing the dashboard leaves Qapture in the tray. Choose **Quit Qapture** from the tray to exit.
2. Use **Alt+A** for a region, **Alt+S** to copy the full desktop, **Alt+W** to select a visible window, and **Alt+Q** to open History on a new installation. Existing installations keep their recorded keys. Check **Keyboard shortcuts** for the active keys. If a key is busy, use **Edit** or **Use available shortcut**.
3. Drag and release to open a region in the editor. To move or resize before committing, enable **Adjust region before editing** on the dashboard. The preference applies to region capture from the dashboard, hotkey, and tray. Drag inside the selection or use its lower-right handle, then press **Enter**. Press **M** to toggle the magnifier and **Esc** to cancel.
4. In the editor, choose a tool and draw on the canvas. For **Text**, click or drag a box and type directly on the image. Click outside or press **Ctrl+Enter** to keep the edit. Double-click a text box with **Select** to edit it again. Use **Copy image** for the Windows clipboard, **Save** for PNG/JPG/WebP, or the pin button for an always-on-top preview. If you configured an export folder, **Save** writes there. The adjacent format menu offers **Save as…** to choose another location.
5. Open **History** to preview, search, reopen, delete, or import pictures. Open **Settings** to configure retention, the export folder, file names, Auto Save and startup. Check **Allow saving editable projects**, click **Save storage settings**, then use **Save to History** in the editor for each capture you want to keep. History retention defaults to Never. Choose a period to remove expired projects when History opens or during hourly cleanup. Press **M** in the editor to add a customizable mouse pointer.

The clipboard path requests exclusion from Windows clipboard history and cloud sync. Solid redaction covers pixels in flattened exports. Editable History files contain original pixels and can expose redacted content when someone reopens them. Auto Save writes a flattened file when closing the editor if enabled. Full desktop copy uses the clipboard directly.

A fresh install leaves Export folder empty and Auto Save off. Save opens the Windows file picker until you select a folder under **Settings → Image export → Browse** and choose **Save storage settings**. **Ctrl+C** in the editor copies the rendered image. In a text field it copies the selected text.

See the [1.0 product review and release schedule (Thai)](docs/V1-RELEASE-REVIEW.th.md) for the rollout target and remaining Windows acceptance checks.

## Develop on Windows

Use Node.js 22 LTS (22.13+ recommended), Rust stable for `x86_64-pc-windows-msvc`, Visual Studio C++ Build Tools with a Windows SDK, and WebView2 Runtime. The Phase 0 workstation used the workspace-local environment recorded in [project status](docs/PROJECT-STATUS.md). [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/)

```powershell
npm ci
npm run tauri -- dev
```

```powershell
npm run lint
npm test
npm run build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
npm run tauri -- build
```

Launch `src-tauri/target/release/qapture.exe` after a conventional release build. The NSIS bundle is under `src-tauri/target/release/bundle/nsis`. Pass `--tray` to the executable to start without creating the dashboard.

See the [project status](docs/PROJECT-STATUS.md) for verified results and the [test plan](docs/TEST-PLAN.md) for interactive checks.
