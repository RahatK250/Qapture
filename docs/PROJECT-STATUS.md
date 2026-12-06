# Project status

## 1.2.0 internal · 2 December 2026

The unsigned x64 installer, standalone executable and SHA-256 manifest are in `.local/release-1.2.0-internal/`.

| Validation | Result |
| --- | --- |
| Automated, build | Frontend lint, 21 unit tests, production build, Rust formatting, Clippy and 22 default Rust tests passed. The NSIS archive passed its integrity check. Its extracted 1.2.0 executable matched the standalone binary apart from Tauri’s three-byte NSIS bundle marker. |
| Automated, Windows | A WebView2 build with an isolated app identifier opened the selector from an existing editor, hid the editor HWND, cancelled, then added two 36 × 36 regions. The 670 × 160 document became 742 × 160. The opt-in Windows overlay drag, resize and magnifier test also passed. |
| Automated, production frontend | The multi-image fixture exercised right/below placement, undo/redo, cancelled selection, editable project serialization and reopening, History thumbnails, moving, resizing and deleting layers, PNG export, and Ctrl+C routing. Browser IPC used synthetic images and a clipboard test double. Editor close and Auto Save regression scenarios passed. |
| Automated, OCR | On the same 32 px Tahoma line “วันนี้มีน้ำ 2 แก้ว”, block recognition returned “วันนีมีนํา 2 แก้ว” and automatic line recognition returned “วันนี้มีน้า 2 แก้ว”. Dark-background text, scattered labels, crop, redaction, retry, empty results and copy routing passed using the bundled worker and models. |
| Manual | No team screenshot sample was supplied for accuracy review. |
| Unexecuted | Clean-machine install, physical multi-monitor add-capture, external clipboard paste, and measuring OCR accuracy on the team’s real images remain open. |

## 1.1.1 internal · 1 December 2026

The unsigned x64 installer, standalone program and SHA-256 manifest are in `.local/release-1.1.1-internal/`.

| Evidence | Result |
| --- | --- |
| Source finding | Every pointer step invalidated both entire selections and the dimensions panel. WM_PAINT drew the dimmed and bright images directly to the overlay in separate passes. |
| Automated | Frontend lint, 21 frontend tests, production build, Rust formatting, Clippy, and 21 Rust unit tests passed. One additional interactive Windows test ran explicitly. The package passed the NSIS archive integrity check. |
| Native Windows drag | The interactive test drove the production overlay with a synthetic desktop. It checked reverse dragging, shrinking, moving, undoing the magnifier's old visual footprint, and the final committed rectangle. No clipboard writes or user captures were needed. |
| Timing | Three alternating debug runs per version, each with 120 large-selection pointer updates. The p95 time for dispatch plus synchronous WM_PAINT ranged from 2.41–2.68 ms on 1.1.0 and 0.22–0.40 ms on 1.1.1. These timings cover application painting on this workstation. Display refresh and end-to-end input latency were not measured. |
| Manual / unexecuted | Physical-mouse feel on the owner's display, high-refresh hardware, and a mixed-DPI two-monitor drag on the new package remain unverified. |

## 1.1.0 internal · 29 November 2026

The unsigned Windows x64 installer, standalone program and SHA-256 manifest are in `.local/release-1.1.0-internal/`. Open a capture in the editor and click **OCR** to read Thai and English, correct the result and copy text. Both models ship with the app.

| Evidence | Result |
| --- | --- |
| Automated build | Lint, 21 frontend unit tests, production build, Rust fmt, Clippy and 19 Rust tests passed. The NSIS archive passed its integrity check. |
| Browser interaction | `scripts/Test-Ocr.mjs` exercised real recognition with the production CSP. It checked Thai and English output, crop and solid-redaction boundaries, editing and copy routing, cancellation, missing-model retry, and blank input. All five editor-close regression scenarios also passed. |
| Packaged Windows app | The initial worker-loading approach passed in Chromium and failed in packaged WebView2. With assets loaded by the editor document, the executable extracted from the final installer recognized “ทดสอบภาษาไทย” and “Invoice 12345”. The result accepted a Thai correction and Esc dismissed the dialog. |
| Accuracy observation | On a synthetic Tahoma sample, “วันนี้มีน้ำ 2 แก้ว” lost tone marks in the first two words. The editable review step allows correction before copying. |
| Manual / unexecuted | Team acceptance, accuracy on ordinary team screenshots, in-place upgrade, and pasting OCR output into an external Windows application remain open. Copy routing and UTF-16 preparation were tested without overwriting the owner's clipboard. |

## 1.0.1 internal · 27 November 2026

Use the unsigned x64 NSIS installer in `.local/release-1.0.1-internal/`. The directory also contains the standalone executable and SHA-256 manifest.

| Evidence | Result |
| --- | --- |
| Regression on Windows | With the 1.0.0 dashboard open, Alt+A left its native window visible while the selection overlay was active. Shortcut and tray callbacks bypassed the button's hide step. |
| Automated build and package | Frontend lint, 21 frontend tests, production build, Rust fmt, Clippy and 18 Rust tests passed. The NSIS archive passed its integrity test. |
| Automated desktop tests | Ran the 1.0.1 executable extracted from the installer. Five shortcut captures hid the dashboard and Esc restored it each time. A minimized dashboard stayed minimized. A separate run checked a known background pixel underneath the dashboard across five frozen captures, alternating the region button and Alt+A. |
| Editor handoff | Captured a 16 × 16 region inside the dashboard's previous bounds with Alt+A. All 256 original editor pixels matched the synthetic background. Closing the editor returned to a visible dashboard. |
| Manual | The owner reported the original behavior. Owner acceptance on the updated package is pending. |
| Unexecuted | Clicking the tray menu, full-desktop clipboard output, window selection, and in-place installer upgrade on 1.0.1. The desktop tests left the clipboard untouched. |

## 1.0.0 internal · 27 November 2026

Prepared the unsigned x64 NSIS installer, standalone executable and SHA-256 manifest in `.local/release-1.0.0-internal/` for the owner and their team. The December date applies to the earlier public-release proposal. Internal installation and use can start with this package.

| Evidence | Result |
| --- | --- |
| Automated | Frontend lint, 21 Vitest tests, production build, Rust fmt, 18 Rust tests and Clippy passed. The overwrite regression exercised a partial write, cleanup, an existing-file collision, and successful retry. Five browser cases with mocked native IPC exercised delayed settings, delayed image loading with a window close request, settings/read and write failures with retry, and disabled Auto Save. The editor and History browser fixture also passed with a reopened project name and the explicit copy action. |
| Package verification | NSIS bundle built successfully. Inspected the unpacked program's product version, verified both delivered file versions, tested the NSIS archive and recorded hashes. |
| Previous desktop evidence | 0.2.5 packaged smoke covered Thai/English text entry, editing and native Save as. |
| Manual, owner-reported | Thai typing works in the editor on the owner's machine. The report covers text entry. Editing existing Thai text and checking the exported glyphs remain unconfirmed on this build. |
| Unexecuted on 1.0.0 | Installation/upgrade/removal on a clean Windows machine, launch of the final package alongside the user's running 0.2.5, and external clipboard paste. Broader Windows/display qualification remains open for public distribution. |

## 0.2.5 Windows preview · 27 November 2026

The [release-readiness review (Thai)](RELEASE-READINESS-0.2.5.th.md) records the current distribution recommendation and a reproduced Auto Save issue when preference loading is delayed.

Use the standalone app or the unsigned x64 installer in `.local/release-0.2.5/`. Text is edited on the image, Size commits on blur or Enter, and the Save split button groups image format and location. Clear History keeps both confirmation buttons together.

| Verification | Result |
| --- | --- |
| Automated source and packaging | Frontend lint, 21 Vitest tests, production build, Rust fmt, 17 Rust tests, Clippy and x64 NSIS packaging passed. Both delivered files matched their build outputs and reported 0.2.5. |
| Automated interaction | Browser fixtures verified grouped History confirmation, font size input, inline editing of a restored project, cancel and undo, text copy routing, and both Save paths. The Windows executable verified sizing on canvas click, injected Thai/English and multiline input, re-edit, and native Save As success and cancellation. Pillow decoded the exported PNG at 620 × 330 and confirmed rasterized text. A fixture image initially landed in the configured export folder under the suggested filename. It was verified and moved into the workspace. |
| Manual review | Inspected the inline text and History confirmation screenshots using synthetic data. |
| Unexecuted | Physical Thai IME, external clipboard paste and installer lifecycle acceptance remain open. |

## 0.2.4 Windows preview and 1.0 target

The proposed public release date is **18 December 2026**, subject to the [product review and release decision (Thai)](V1-RELEASE-REVIEW.th.md). The standalone program and unsigned installer are in `.local/release-0.2.4/`.

| Verification | Result |
| --- | --- |
| Automated | Frontend lint, 20 frontend tests, production build, Rust fmt, 17 Rust tests, Clippy and x64 NSIS build passed. Both delivered files matched their build outputs and reported 0.2.4. Production browser fixtures with mocked IPC verified navigation, History refresh, folder choose/cancel/save and text styling before placement. Ctrl+C on entry produced a 240 × 140 RGBA payload. Pillow independently decoded real PNG, JPG and WebP encodings and checked the redaction center and background. |
| Manual review | Inspected a packaged 0.2.3 editor screenshot and the revised 0.2.4 browser-rendered Settings screen. |
| Unexecuted | 0.2.3 was running during review. 0.2.4 packaged interaction, native folder selection, inter-app clipboard, physical Thai input and release-matrix qualification remain open. |

## 0.2.3 Windows preview

Run `.local/release-0.2.3/Qapture-0.2.3.exe` or use the unsigned x64 installer in the same directory. The Editor opens at 1280 × 840 logical pixels when space allows. Dropdowns and fields use themed styling, and toolbar and canvas focus styling avoids default black outlines while preserving keyboard focus.

| Verification | Result |
| --- | --- |
| Automated | Frontend lint, 18 frontend tests, production build, Rust formatting, 17 Rust tests, Clippy, and x64 packaging passed. Packaged Windows automation verified the wider editor, export menu and Escape, hand and typing annotations, canvas focus, and separate presets with the same name. Earlier presets remained accessible. Browser fixtures exercised the retention menu in both themes. |
| Manual | Reviewed the packaged editor screenshot with a synthetic image. Reviewed export defaults and installer configuration. |
| Unexecuted | A fresh installer run and the native file picker on a clean Windows installation were outside this check. |

The installer does not configure an export folder. Fresh preferences use an empty path and Auto Save off. Save invokes the Windows file picker until a folder is configured in Settings.

## 0.2.2 Windows preview

The reported screenshots show the old layout. The running executable and the Windows sign-in entry both pointed to the earlier `.local/dashboard-hide-target/release/qapture.exe`. The updated title reads Qapture 0.2.2. The new executable is at `.local/release-0.2.2/Qapture-0.2.2.exe`.

Settings now groups History, Image export, and Startup. The editor has a wider labeled project field and a close button in the themed preset panel.

Frontend lint, 17 frontend tests, production build, Rust formatting, 17 Rust tests, Clippy, and x64 packaging passed. Browser fixtures verified Settings at default and minimum sizes, retaining settings, preset selection and deletion, and unchanged canvas size. The packaged app was not launched while the earlier version was in use.

## 0.2.1 Windows preview

The running build at the time of the UI report was the previous standalone release in `.local/dashboard-hide-target`. The updated window titles show Qapture 0.2.1. Use `.local/release-0.2.1/Qapture-0.2.1.exe` or the unsigned x64 installer in the same directory.

Region adjustment persists in local settings and applies to dashboard, hotkey, and tray region capture. The presets panel uses themed rows with color swatches, and the editor footer groups the project name and Save to History.

| Verification | Result |
| --- | --- |
| Automated | Frontend lint, 17 frontend tests, production build, Rust formatting, 17 Rust tests, Clippy, and x64 packaging passed. Browser fixtures verified the adjustment control, the themed preset rows in light and dark, and unchanged canvas dimensions with the panel open at 620 × 480. |
| Manual | Reviewed the synthetic editor layout in the browser. |
| Unexecuted | Packaged Windows interaction was deferred at the user's request so they can test the updated build together. |

## Unreleased Annotation Editor changes

Project name is wider, and annotation presets open in a floating panel with the selected name, apply, save, and delete controls. A browser fixture at 620 × 480 verified the canvas dimensions stayed unchanged and exercised apply, delete, persistence, and Escape. Frontend lint, 17 frontend tests, production build, Rust formatting, 16 Rust tests, Clippy, and NSIS packaging passed. Packaged visual verification was deferred while the earlier version was running. The new executable is at `.local/presets-target/release/qapture.exe`.

History and Settings now have separate screens. History renders the saved crop and annotations as local thumbnails, including projects saved with earlier versions. Optional expiration uses the saved project timestamp, defaults to Never, and runs on History access and hourly while Qapture is running. Capture starts immediately. The editor supports editable arrow and click-highlight mouse pointers.

Frontend lint, 17 frontend tests, the production build, Rust formatting, 16 Rust tests, Clippy, and x64 NSIS packaging passed. Browser automation with mocked IPC checked an older project preview with solid redaction, separate screens, the retention setting, and saving a click-highlight pointer. Packaged desktop review was deferred while the earlier Qapture instance was running. The new executable is at `.local/dashboard-hide-target/release/qapture.exe`.

Dashboard captures now disable the Windows hide transition and confirm that the dashboard is hidden before capture. The packaged Windows build passed five consecutive zero-delay region captures over a known background, including dashboard restoration between captures. Frontend lint, 15 frontend tests, production build, Rust formatting, 15 Rust tests, Clippy, and NSIS packaging passed for this fix. The clipboard path was outside this test.

The editor has a left tool rail and upper undo, redo and zoom controls. Ctrl+C is handled across the editor window once the capture loads, while text fields retain text copy. The editor restores the last explicitly selected tool in addition to its properties.

| Verification | Result |
| --- | --- |
| Automated | Frontend lint, 15 frontend tests, production build, Rust formatting, 15 Rust tests, Clippy with warnings denied, and x64 NSIS packaging passed. A browser fixture with mocked native commands checked the image copy request before clicking, text input bypass, tool restoration, and layout in both themes at 620 × 480 and 1000 × 720. An optimized Windows fixture passed import, native canvas dimensions and color, rectangle drawing, undo/redo, pin creation, and native Save As for PNG. An independent decoder confirmed the annotated PNG at 420 × 240. |
| Manual | Reviewed both themes on Windows using the same synthetic image. |
| Unexecuted | Successful Windows clipboard publication, external paste and 1080p timing were deferred to keep the user's clipboard intact. Clean install, upgrade, and uninstall are pending. |

The current checkout uses workspace-local Rust 1.95.0, MSVC 19.44.35230 and Windows SDK 10.0.26100. Load the environment with `. ./.local/build-env.ps1` before building or testing native code.

The current standalone executable is `src-tauri/target/release/qapture.exe`. The unsigned installer is `src-tauri/target/release/bundle/nsis/Qapture_0.2.0_x64-setup.exe`.

The current desktop smoke passed on Windows 11 with a 1920 × 1080 primary display at 100% and a 2560 × 1600 secondary display at 200%, positioned to the right with Y = −261. It verified dimming, overlap protection, the editor handoff, exact fixture pixels across the physical seam, magnifier samples on both displays, full-desktop clipboard contention and recovery, shortcut reservation, dashboard destruction and second-launch restoration.

A second editor fixture exercised Pen, Rectangle, Ellipse, Arrow, Line, Highlighter, Text, Step number, Blur, Mosaic and Solid redaction. Each rendered on the Windows build and round-tripped through undo and redo. The fixture also verified crop dimensions, crop undo, select, move, duplicate and delete.

| Current measurement | Result |
| --- | --- |
| Warm overlay and cancellation | 139.2 ms p95 and 140.6 ms maximum for the first passing run. 99.1 ms p95 and 99.2 ms maximum on the second. All 20 sessions returned to idle in each run. |
| Dashboard startup | 1,102.9 ms and 1,384.5 ms from launch, one sample per passing run. |
| Idle after closing dashboard | 39.2 MiB and 39.1 MiB respectively, one process and 0.00% rounded host CPU in both isolated runs. Each used a five-second settle and an observation of about five seconds. An earlier run retained six processes and measured 414.7 MiB after a 15-second settle. Repeat to qualify teardown. |
| Tray-only startup | 26.4 MiB, zero child processes in one sample. |

## 0.2.0 Windows preview

Run the standalone `.local/release-0.2.0/Qapture.exe`, or quit older Qapture versions from the tray and run `.local/release-0.2.0/Qapture_0.2.0_x64-setup.exe` to install. The preview keeps the existing application identifier. The installer is unsigned.

| Verification | Current result |
| --- | --- |
| Automated source and packaging | Frontend lint, 12 frontend tests, production bundle, Rust formatting, Clippy with warnings denied, 15 Rust tests, and optimized x64 NSIS packaging passed. |
| Windows fixture | Verified delayed window capture at 720 × 460, adjusted region at 240 × 140, image import, Thai/English entry and text movement, undo/redo, crop, clipboard contention, pin creation, opt-in project retention, search, reopen, deletion, configured PNG export and automatic PNG/JPG/WebP export. Independently decoded the exported PNG and JPG dimensions. The PNG redaction sample was opaque. |
| Optimized desktop smoke | Passed physical monitor bounds, dimmed background, overlapping capture protection, frozen popup pixels with configured non-Alt keys, mixed-DPI monitor seam, full-desktop clipboard contention, shortcut reservation, close to tray and second-launch dashboard restoration. |
| Manual | Reviewed the synthetic editor screenshot for Thai tone marks, multiline text and crop presentation. A native Save As operation returned successfully and the output PNG decoded as 500 × 300. |
| Pending | Successful external paste, physical Thai IME input, sleep/wake, clean install/upgrade/uninstall, sign-in startup, Windows 10/4K/200% regression and the statistical reliability target. The clipboard was preserved. |

An optimized isolated build used the Windows 11 workstation's 2560 × 1440 display at 100% and 1920 × 1200 display at 125%. The second display has a negative X origin.

| Metric | Observed | Target |
| --- | --- | --- |
| Warm hotkey to overlay | 75.9 ms p95 and 100.4 ms maximum, 20 samples | p95 ≤ 200 ms |
| Warm open and cancel | 20 of 20 returned to idle | ≥99.9% in a qualification run |
| Dashboard startup | 1,544.4 ms from launch, one sample | ≤ 2 s |
| Idle tray CPU and memory | 0.00% host CPU rounded over 4.2 s, 29.7 MiB combined working set | ≤ 1% CPU, ≤ 100 MB stretch target |
| Successful 1080p clipboard export | Unmeasured | ≤ 300 ms |

See [Feature audit](FEATURE-AUDIT.md) for the baseline, implementation and advanced backlog.

## Project foundations

The prototype is implemented with Tauri 2, React, TypeScript, Vite, Tailwind CSS, and Rust. It includes tray capture, a single-instance dashboard, persistent shortcuts, native desktop capture and region selection, and native-resolution clipboard export. After the Phase 0 review, the capture UX preview added the initial quick editor.

## 0.1.2 Windows demo

Use `.local/release-0.1.2/Qapture.exe` to try the demo. Use `.local/release-0.1.2/Qapture_0.1.2_x64-setup.exe` to install. Quit earlier copies from the tray before launching. The installer uses the same application identifier and settings location.

| Verification | Result |
| --- | --- |
| Automated source checks | Frontend lint, nine frontend tests, production build, Rust formatting, Clippy with warnings denied, and thirteen Rust tests passed. |
| Automated Windows UI | An isolated build opened at 920 × 740. With two real Win32 hotkey conflicts, the idle dashboard and lower recorder had zero page and pane overflow in both themes at 920 × 740, 720 × 620 and 540 × 500. Recovery registered an available alternative for one action, restored the original for the other after its fixture released it, and both registered again after restart. |
| Manual review | Reviewed the Windows dashboard screenshot for spacing, readability and visibility of both settings rows. |
| Packaged executable | Verified both delivered files match their optimized build outputs and carry version 0.1.2. Launched the standalone executable and confirmed the Qapture dashboard window opened. |
| Unexecuted | In-place installation, clean-machine installation and successful paste into a second application. The existing running Qapture and clipboard were preserved. |

The proposed [1.0 release criteria](DEVELOPMENT-PLAN.md#proposed-10-release-criteria) cover export, editing, Windows qualification, and distribution.

## 0.1.1 release

The standalone Windows executable is `.local/release-0.1.1/Qapture.exe`. The unsigned x64 NSIS installer is `.local/release-0.1.1/Qapture_0.1.1_x64-setup.exe`. The installer retains the original application identifier and settings location.

The dashboard shows illustrated capture controls and records shortcuts from key presses. Its idle content fits at the default and minimum sizes without scrollbars. Region capture dims the surrounding desktop and opens the editor on release. The editor provides pen, rectangle, arrow, undo, redo and clipboard copy.

| Test type | Results |
| --- | --- |
| Automated source checks | Frontend lint, nine Vitest tests, production bundle, Rust formatting, Clippy, and ten Rust tests passed. |
| Dashboard 0.1.1 | An isolated Windows build verified both themes at 720 × 620 and 540 × 500. Every idle control fit without scrolling. Expanding the lower shortcut form scrolled the content while the header stayed visible and no scrollbar appeared. |
| Capture workflow | The preceding isolated preview verified key recording and persistence, dimming and unchanged selected pixels, editor handoff, native dimensions and colors across the monitor seam, drawing and undo/redo, protected clipboard contention, and the return to the dashboard. |
| Unexecuted | Successful copy/paste, updated capture benchmarks, an in-place installer upgrade, and clean-machine installation. The existing installation and clipboard were left intact during testing. |

## Environment audit · 25 November 2026

The active checkout was empty and had no Git metadata. The path from the brief did not exist on this workstation. Work was initialized in the active checkout at `C:\Users\User\Documents\GitHub\Qapture`, with local Git on `main`.

| Dependency | Audit result |
| --- | --- |
| Windows | Windows 11 Home Single Language x64, build 26300 |
| Node.js | 22.12.0 |
| npm | 10.9.0 |
| Git | 2.47.1.windows.1 |
| WebView2 Runtime | 158.0.4370.33 |
| Rust, Cargo, Rustup | Absent on the system. Workspace-local Rust and Cargo 1.95.0 and Rustup 1.29.3 used for verification. |
| Visual Studio C++ Build Tools | No installed toolchain found. Microsoft compiler/linker files were extracted in the workspace. Compiler 19.44.35230, linker 14.44.35230. |
| Windows SDK | No installed SDK found. Workspace-local 10.0.26100 headers/import libraries and SDK BuildTools 10.0.26100.9457 were used. |

Toolchain binaries and caches are ignored under `.local`. No system-wide dependency installations or OS settings changes were required. Cargo 1.100.0 initially failed to start a build script on this host. Validation used 1.95.0 with retries for intermittent Windows process-launch errors. The original npm version's peer-dependency resolver failed on Vitest 4. Vitest 3.2.7 is locked for this prototype.

To reuse the toolchain already provisioned in this checkout, dot-source `.local/build-env.ps1` from the project root before running Cargo or the Tauri CLI. A fresh checkout can use the standard Windows prerequisites in the [README](../README.md).

## Validation

The desktop test fixture runs on the workstation's 1920 × 1200 display at 125%, with a negative X origin, and its 2560 × 1440 primary display at 100%. The fixture stores no screenshot files. The timings JSONL contains outcomes and durations only.

| Test type | Results |
| --- | --- |
| Automated source checks | Passed frontend lint, three Vitest tests, TypeScript/Vite production bundle, Rust formatting and Clippy, and six Rust tests. The Tauri development runner also loaded the React dashboard through Vite. |
| Automated desktop smoke | Passed release launch, close to tray, second-launch dashboard restoration, Windows hotkey reservation, frozen popup pixels, repeated-trigger protection, physical monitor bounds, mixed-DPI selection across the seam, native clipboard contention and cleanup in both capture modes, and 20 warm selection/cancel cycles |
| Dashboard interaction | Windows accessibility automation observed the conflict error when another process reserved the requested chord. Dashboard IPC tests confirmed the old shortcut stayed registered after a conflict, a successful update released it, and the new shortcut survived restart. |
| Manual checks | Tray menu clicks, visual checks on other Windows configurations, clipboard paste into Paint, and clean-machine install remain open. |
| Unexecuted | Successful native clipboard publication and its 1080p timing were skipped to preserve the user's clipboard. Windows 10, 4K, 200%, HDR, RDP, and a ≥99.9% reliability run also remain open. |

## Phase 0 release benchmark

| Metric | Observed | Proposed target |
| --- | --- | --- |
| Warm overlay | 90.3 ms p95, 94.3 ms maximum, 20 samples | p95 ≤ 200 ms |
| Dashboard startup | 1,988.1 ms from process launch and 738.9 ms from Rust entry, one sample | ≤ 2 s |
| Idle tray CPU | 0.00% of host CPU rounded, measured over 4.3 s | ≤ 1% |
| Idle tray working set | 28.0 MiB across one associated process after dashboard close | ≤ 100 MB stretch |
| 1080p clipboard export | Pending successful publication and paste measurement | ≤ 300 ms |
| Controlled capture reliability | 20 of 20 warm region open/cancel cycles in this smoke run | ≥ 99.9% under a qualification test |

Overlay timing starts at the Qapture shortcut handler and stops after initial native paint and a compositor flush. Startup is a process-cold observation on an already running desktop. The test does not flush OS caches. Idle memory includes associated processes visible in the process tree. Sample sizes are suitable for a feasibility check. Repeat startup, idle, and reliability measurements across the qualification matrix.

## Phase 1 backlog

1. Review the prototype and agree on the Windows and display validation matrix.
2. Finish clipboard and installer acceptance, then add PNG export and resizable selection.
3. Prototype a non-destructive Konva editor on a native-size 4K image and test the projected WebView memory cost. Establish object transforms, command history, and Thai IME behavior before adding all tools.
4. Qualify idle and editor-active performance, with Windows Graphics Capture or Desktop Duplication experiments if the GDI backend misses agreed coverage.

See the [known issues](KNOWN-ISSUES.md), [test plan](TEST-PLAN.md), and [development plan](DEVELOPMENT-PLAN.md).
