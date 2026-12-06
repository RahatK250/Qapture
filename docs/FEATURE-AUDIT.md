# Qapture feature audit

**Current decision, 2 December 2026.** Version 1.2.0 implements multi-image editing and updates offline OCR. Windows WebView2 capture and production browser results are recorded in [Project status](PROJECT-STATUS.md). The baseline table below describes 0.1.2.

Baseline is 0.1.2 at `81a0e6b`. The worktree was clean. The packaged dashboard was running on Windows. Verification below includes prior recorded desktop checks where noted. Source entry points are `App.tsx`, `Editor.tsx`, `session.rs`, `native/overlay.rs`, `shortcuts.rs`, and the tray and settings modules.

| Baseline feature | Classification | Evidence |
| --- | --- | --- |
| Region and full desktop | IMPLEMENTED AND VERIFIED | Native GDI snapshot, region-to-editor, full-desktop clipboard format and contention path. External paste remains pending. |
| Multiple monitors, mixed DPI and negative origins | IMPLEMENTED AND VERIFIED | Prior 100%/125% Windows fixture across the display seam. Windows 10, 4K and 200% qualification remain pending. |
| Frozen overlay, menus, dimensions, cancel, repeat and session recovery | IMPLEMENTED AND VERIFIED | Captures before overlay creation. Prior fixture checked popup pixels, dimming, exact crop and repeated sessions. |
| Window capture, delay, movable/resizable selection and magnifier | MISSING | Region selection commits on pointer release. |
| Pen, rectangle, arrow and creation undo/redo | IMPLEMENTED AND VERIFIED | Quick editor and controlled Windows interaction. |
| Select, ellipse, line, highlighter, text, numbered steps, blur, mosaic, redaction, crop | MISSING | Only the three quick editor tools exist. |
| Object movement, resize, delete, duplicate, reordering, opacity and property editing | MISSING | Marks are append-only and have no identity. Color and width set future marks. |
| Non-destructive image model and undo | PARTIALLY IMPLEMENTED | Original pixels are separate. History only handles newly added marks. |
| Thai/English text, multiline, styles, alignment and IME | MISSING | Editor has no text input. |
| Editor controls, light/dark and dimensions | PARTIALLY IMPLEMENTED | The toolbar, tooltips, active tools, theme and dimensions exist. Fit is automatic. Zoom, contextual properties and remembering tool preferences are absent. |
| Native clipboard | PARTIALLY IMPLEMENTED | Native DIB and native-size compositing exist. The current clipboard was preserved during testing, so independent paste and 1080p publication latency remain pending. |
| PNG, JPG, WebP, naming, path and auto save | MISSING | There is no save command. |
| History, local retention, search, delete, reopening projects, image import, pinning and presets | MISSING | No history or storage UI. |
| Tray, global keys, editable keys, conflict recovery, dashboard, persisted settings, single instance, background operation and quit | IMPLEMENTED AND VERIFIED | Native tray and settings, registered bindings, close to tray and restart covered by prior checks. Defaults differ from the new brief. |
| Start with Windows | MISSING | No login registration. |
| Windows installer | IMPLEMENTED BUT UNVERIFIED | Unsigned x64 NSIS artifact built. Clean install, upgrade and removal on the release matrix pending. |
| Bedrock UI/backend integration | IMPLEMENTED AND VERIFIED | Existing visible features call live IPC commands scoped by Tauri window capability. No placeholder editor tools found. |
| Sleep/wake, current performance and reliability qualification | IMPLEMENTED BUT UNVERIFIED | Historical timings in project status. Current build needs remeasurement. |

## Advanced roadmap

Baseline status for every item is **MISSING**.

| Feature | Feasibility, dependencies and remaining work |
| --- | --- |
| Expected vs Actual and side-by-side | Reuse local image decoding and native-pixel rendering. Define independent layout and captions before exposing export. |
| Stitching and multiple-image canvas | 1.2.0 supports manually arranged image layers. Automatic stitching needs overlap matching and manual correction. |
| Scrolling capture | Needs consented window scrolling, repeatable frame capture and sticky-element handling. Test against representative apps. |
| Thai and English OCR | Released in 1.1.0 with bundled models. Validate accuracy on representative team captures. |
| Spotlight and advanced magnifier | Can reuse a frozen frame. Validate pointer tracking, color sampling and scaled displays. |
| Screen recording and GIF | Evaluate Windows Graphics Capture, encoder availability, capture indicators and temporary storage. |
| Templates and automation actions | Reuse the document model once stable. Define local actions and explicit file-write settings. |
| AI and integrations | Optional future scope. |

## Implementation after the audit

| Feature | 0.2.0 preview status |
| --- | --- |
| Region, full desktop, tray lifecycle, shortcuts and capture sessions | IMPLEMENTED AND VERIFIED in source checks and controlled Windows workflows. Existing bindings migrate forward. A fresh profile uses Alt+A, Alt+S, Alt+W and Alt+Q. An Alt chord can dismiss a Windows context menu before the frame is sampled. |
| Window capture | IMPLEMENTED AND VERIFIED with a visible-window fixture. GDI captures the composed desktop inside the selected window bounds. |
| Region adjustment and magnifier | IMPLEMENTED AND VERIFIED for native adjustment. Move, lower-right resize and Enter produced the expected crop. M toggled in the fixture. Mixed-DPI magnifier alignment still needs visual qualification. |
| Annotation shapes, transforms, styling, crop and undo/redo | IMPLEMENTED BUT UNVERIFIED across every tool. Source tests exercise history, transforms, Unicode metadata and bounds. The Windows fixture covered drawing, undo/redo, text movement and crop. |
| Thai, English and Unicode text | IMPLEMENTED BUT UNVERIFIED with physical Thai keyboard/IME. The fixture typed multiple lines, visibly rendered Thai marks and reopened editable text. |
| Native clipboard | PARTIALLY IMPLEMENTED for release acceptance. Native full-size and crop-packet paths exist. The cropped contention case passed. Successful inter-app paste and 1080p publication latency remain pending on a disposable clipboard. |
| PNG, JPG, WebP, Auto Save, directory and naming | IMPLEMENTED AND VERIFIED on a controlled image. PNG and JPG dimensions were decoded independently. WebP signature, the flattened opaque redaction and configured output were checked. Native Save As was exercised on the fixture, with latency varying across runs. |
| History, retention, search, deletion, reopen and image import | IMPLEMENTED AND VERIFIED on a controlled image. Users enable editable retention and explicitly keep a project. Auto Save produces a separate flattened file on editor close when enabled. |
| Pin, presets and Start with Windows | IMPLEMENTED BUT UNVERIFIED end to end. Pin creation passed. Login, installer startup-entry removal, and persistent preset interaction need manual verification. |
| Advanced features and public release | BLOCKED by release gates. Clipboard interoperability, sleep/wake, the full Windows and display matrix, release signing and install/upgrade/removal qualification are pending. The advanced feasibility table remains active. |

The Annotation Editor reference layout and window-level Ctrl+C are implemented in the current checkout. Frontend source checks and packaged layout review passed at the default window size. External paste immediately after opening, text copy, and physical IME regression checks are pending.

The packaged build passed five consecutive zero-delay captures started from the dashboard. Pixels in the former dashboard bounds showed the fixture background in the frozen overlay.

## Acceptance checklist

Recorded results refer to the 0.2.0 preview fixtures in [Project status](PROJECT-STATUS.md). Repeat the listed checks on the current release candidate before marking an item accepted. Use the Windows scenarios in the [test plan](TEST-PLAN.md).

The current Windows candidate rendered all eleven drawing and effect tools successfully and returned to the original pixels on undo. Crop, select, move, duplicate and delete passed representative interactions. The remaining checks below cover additional properties, exports and platform cases.

| # | Feature | Evidence or remaining acceptance check |
| --- | --- | --- |
| 1 | Region Capture | Fixture verified crop dimensions and editor handoff. |
| 2 | Full Screen Capture | Fixture verified monitor bounds and clipboard contention. Successful paste is pending. |
| 3 | Window Capture | Fixture verified a visible window crop. Check composition when windows overlap. |
| 4 | Multi-monitor Support | Current fixture verified exact colors across a seam with a negative Y origin. Verify black output pixels in the gap. |
| 5 | Mixed DPI Scaling | Current fixture verified the physical seam at 100%/200%. Check magnifier alignment. |
| 6 | Delayed Capture | Removed by product request. Capture starts immediately. |
| 7 | Resize / Move Capture Selection | Earlier fixture verified moving, resizing and committing dimensions. The 0.2.1 setting now persists and is read by every region capture entry point. Recheck both values on the packaged app. |
| 8 | Real-time Pixel Dimensions | Check that the displayed dimensions track drag and resize and match the image. |
| 9 | Selection Magnifier | Current fixture verified the expected sample color on each side of the 100%/200% seam. |
| 10 | Rectangle | Verify stroke, move, resize and flattened export. |
| 11 | Ellipse | Verify stroke, move, resize and flattened export. |
| 12 | Arrow | Verify arrowhead direction, resize and flattened export. |
| 13 | Line | Verify endpoints and flattened export. |
| 14 | Freehand | Drawing exercised in the fixture. Check fine strokes at multiple zoom levels. |
| 15 | Highlighter | Check opacity and underlying pixels in the export. |
| 16 | Thai / English Text | Fixture rendered multiline text. During 1.0.0 internal acceptance the owner confirmed typing Thai in the editor on their machine. |
| 17 | Auto Step Number | Check numbering, duplicate and reopen. |
| 18 | Blur | Check bounds, effect order and responsiveness at 4K. |
| 19 | Mosaic | Check bounds, effect order and responsiveness at 4K. |
| 20 | Solid Redaction | Fixture verified an opaque PNG pixel. Inspect edge pixels and other export formats. |
| 21 | Crop | Fixture verified crop. Compare copy and file output dimensions and undo. |
| 22 | Select / Move / Resize Object | Fixture moved text. Exercise selection and transforms across tool types. |
| 23 | Delete / Duplicate Object | Check both commands and undo/redo in the desktop editor. |
| 24 | Undo / Redo | Fixture exercised history. Check deletion, reordering and style changes. |
| 25 | Color Picker | Check a style change before and after drawing and in export. |
| 26 | Stroke Width / Opacity | Check both controls and resulting exported pixels. |
| 27 | Font Size / Style | Check family, size, bold, italic, alignment and background in both languages. |
| 28 | Edit Existing Text | 0.2.5 browser fixture reopens editable text on the canvas, edits a restored mark, and covers commit, cancel, undo and text-copy routing. Check physical Thai IME. |
| 29 | Copy Image to Clipboard | Check Ctrl+C before clicking the editor, then paste into Paint. Measure 1080p. |
| 30 | Save Image | Fixture verified native Save As. Repeat cancel, retry and reopen. |
| 31 | Auto Save | Fixture produced three file formats. Check enabled, disabled and write-failure cases. |
| 32 | Capture History | Fixture verified retention, search and deletion. 0.2.4 browser fixture verified a mounted list updates on a save event. Repeat across the packaged dashboard and editor. Check disabled retention and clear. |
| 33 | Import Image | Fixture imported an image. Check supported formats and invalid files. |
| 34 | Pin to Screen | Fixture created a pin. Verify topmost behavior and independent close. |
| 35 | Custom Presets | Check save, apply and restart persistence. |
| 36 | Re-edit Previous Capture | Fixture reopened an editable project. Re-export after changing an annotation. |
| 37 | Expected vs Actual Comparison | Missing. Depends on multi-image documents. |
| 38 | Image Stitching | Missing. Needs alignment and a bounded output. |
| 39 | Scrolling Capture | Missing. Needs platform and application compatibility testing. |
| 40 | Thai / English OCR | Implemented in 1.1.0. The production editor fixture recognized Thai and English offline and excluded text outside the crop and under solid redaction. 1.2.0 adds automatic line detection and a sparse-label mode. Accuracy on broader team samples is open. |
| 41 | Multiple Image Canvas | Implemented in 1.2.0. Add, arrange, export and reopen editable captures. Native repeat/cancel and production editor project round-trip checked. |
| 42 | Export PNG / JPG / WebP | Pillow independently decoded all three 0.2.4 browser-encoded outputs, including WebP, with expected dimensions and an opaque black center sample. Verify crop edges and native file delivery on the signed RC. |
| 43 | System Tray | Fixture verified close-to-tray. Exercise all menu actions and quit. |
| 44 | Global Hotkeys | Fixture checked region/full desktop. Verify all four actions on a clean profile. |
| 45 | Custom Keyboard Shortcuts | Fixture verified conflicts and recovery. Check migrated bindings for all actions. |
| 46 | Start with Windows | Verify login, preference removal and uninstall cleanup. |
| 47 | Single Instance | Fixture verified second-launch dashboard restoration. |
| 48 | Light / Dark Theme | Check the dashboard and the revised editor in both themes. |
| 49 | Main Dashboard | Fixture verified dashboard lifecycle. Check current controls at minimum size. |
| 50 | Settings | Verify that changes persist across restart. |
| 51 | Remember Last Used Tools | Tool properties and the explicitly selected tool are stored locally. Verify after a full application restart. |
| 52 | Windows Installer | Unsigned NSIS package recorded. Clean install, upgrade, uninstall and signing are pending. |
| 53 | Error Recovery & Diagnostics | Fixture verified contention and cancellation. Check sleep/wake and timing-only opt-in logs. |

Optional automatic expiration passed a Rust fixture with old and fresh projects and an exported file. Browser fixtures checked annotated previews and editable pointer objects. Packaged desktop verification of these additions is pending.

### Implementation files and outputs

- Native capture and desktop integration are in `session.rs`, `native/overlay.rs`, `native/screen.rs`, `shortcuts.rs`, `settings.rs`, `tray.rs` and `startup.rs`.
- Native export, pinning and editable projects are in `editor.rs`, `export.rs`, `pin.rs` and `storage.rs`. IPC registration and window-specific capabilities are defined in `main.rs`, `build.rs` and `capabilities/`.
- The dashboard and history use `App.tsx`, `History.tsx` and their styles. The editor, preview and document model use `Editor.tsx`, `EditorProperties.tsx`, `Pin.tsx`, `editor-document.ts`, `markup.ts` and `editor.css`.
- Build outputs and measured and pending verification are recorded in [Project status](PROJECT-STATUS.md). The [README](../README.md) covers setup and launch.
