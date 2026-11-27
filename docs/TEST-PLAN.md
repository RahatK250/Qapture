# Test plan

For 1.0.0 run `npm run build` and `node scripts/Test-EditorClose.mjs` with Playwright and Chromium available (Playwright may be supplied through NODE_PATH). This test uses an in-memory synthetic image and mocked Tauri commands. Run the Rust test `failed_overwrite_preserves_original_and_allows_retry` on Windows for filesystem overwrite and collision behavior.

For inline text, clear Size and type a replacement, then place a text box without pressing Enter. Repeat on an existing box. Type Thai with a physical IME and press Enter during composition, enter another line, and use Ctrl+Enter to commit. Reopen with double-click, cancel an edit with Esc, and undo the last committed edit. Verify that Copy image, Save, and Save to History include committed text. Check the Save split button and Ctrl+Shift+S with and without an export folder.

For the signed 1.0 candidate, follow the [dated acceptance plan](V1-RELEASE-REVIEW.th.md). Verify Browse with a real folder, Cancel, and a previously configured folder that has been moved. Save a project from an imported image while History stays open and check that the new preview appears. Test Ctrl+C before the first editor click with a disposable clipboard, then repeat with a cropped capture and with text selected in an input.

Run the frontend and Rust checks in the [README](../README.md). Record automated unit and interactive desktop results independently.

Run the automated Windows smoke check from an unlocked test desktop with Qapture closed and the default shortcuts available. Use `-UseFunctionKeys` after setting Region to Ctrl+Shift+F9 and Full desktop to Ctrl+Shift+F10 to verify frozen menu pixels. The fixture briefly takes focus and moves the pointer. It reads only known fixture pixels and logs only outcomes and timings.

```powershell
powershell.exe -NoProfile -STA -File scripts/Test-Desktop.ps1 -Executable src-tauri/target/release/qapture.exe
```

Add `-TestClipboard` on a test desktop with an empty clipboard to check successful editor and full-desktop copies. The default run exercises full-desktop clipboard contention without replacing the current clipboard item. To check interoperability manually, paste a controlled capture into Paint and compare its dimensions with the overlay.

Use `-IdleSettleSeconds 15` to compare memory after dashboard teardown with a longer settling period. Record the setting alongside the measured process count and working set.

| Desktop scenario | Expected result |
| --- | --- |
| Open and resize the dashboard | Capture actions and both shortcut rows fit at the default and minimum sizes without scrollbars |
| Open Shortcuts from the dashboard header | At normal and minimum sizes, the Keyboard shortcuts heading scrolls into view and receives a visible focus outline. |
| Edit the lower shortcut with both bindings unavailable | At 920 × 740, 720 × 620 and 540 × 500 both settings rows and the recorder fit with zero scrolling. Cancel returns focus to Edit. |
| Recover startup conflicts | Reserve both saved keys in a second process. Keep one reserved and release the other before recovery. Confirm an alternate for the busy key, reuse of the released key, and both bindings active after restart. |
| App open and dropdown expanded | Frozen image contains the visible surface present at trigger time |
| Start a capture from the dashboard | Place the dashboard over a known background, click Capture a region, and select across its former bounds. Verify the frozen frame and crop show the background without the dashboard. Cancel and repeat after the dashboard returns. |
| Drag both directions | The selection stays bright, surrounding pixels dim, and mouse release opens the exact crop in the editor |
| Draw and undo in the editor | Marks appear at the intended location and undo restores the original pixels |
| Record a Qapture hotkey while editing | The pressed combination appears without starting a capture |
| Repeat shortcut during selection | One selection window remains active |
| Escape, then retry | Existing frame is released and the next trigger succeeds |
| Clipboard copy | Paste reproduces image dimensions and fixture colors |
| Full desktop | Output covers both monitor rectangles and pads topology gaps |
| Different monitor scales | Region start and end align to the pointer on both monitors and across their seam |
| Another process owns a key | Conflict is shown, the previous binding remains active |
| Launch twice | The first instance retains tray and hotkey ownership |
| Tray while dashboard is closed | Capture, dashboard restore, and quit are available |

| Editor and productivity scenario | Expected result |
| --- | --- |
| Save to History | Enable editable projects in Settings. Save an annotated crop, check its thumbnail, then reopen it and edit an existing annotation. Test a legacy project, redacted preview, and pagination. |
| History expiration | Compare expired and fresh fixture projects with Never and 1 day in Settings. Verify automatic cleanup keeps fresh projects and exported images. |
| Mouse pointer | Place all four styles, change color, size and opacity, move and resize them, then save and reopen the editable project. |
| Adjust and magnify | Drag a selection, move it, resize from the lower-right corner, toggle M and commit with Enter. Verify pixel dimensions on each monitor. |
| Region adjustment preference | With Adjust off, confirm mouse release opens the editor. With Adjust on, confirm mouse release leaves the selection in place and Enter opens the editor. Repeat both from the dashboard, the region hotkey, and the tray, including after restarting Qapture. |
| Visible window capture | Hover and click a real window, compare the opened crop to its visible desktop bounds. |
| Text and shortcuts | Type multiline Thai with the Windows keyboard or IME, select and copy text, blur the field, then test editor and global shortcuts. |
| Annotation Editor layout and quick copy | At the default and minimum window sizes in both themes, check the left tool rail, active tool, upper undo/redo and zoom controls, and canvas scrolling. Open a region and press Ctrl+C before clicking any editor control, then paste into Paint. Repeat with a crop and annotation. Select text in the annotation field and confirm Ctrl+C copies the selected text. |
| Editable layers | Create, move, resize, change properties, delete, reorder, undo and redo. Reopen enabled History and verify the same objects remain editable. |
| Local export | Cancel the native Save dialog, retry, then independently open PNG, JPG and WebP. Verify output size and inspect a solid-redacted pixel. |
| Storage controls | Verify a fresh profile writes no capture files. Enable local retention or Auto Save, set a folder and file prefix, search/reopen/delete projects, and clear retained files. |
| Pin, presets and login | Verify pin stays above other apps and closes independently, a named preset survives restart, and Start with Windows opens only the tray on next login. |
| Presets and project name | At the minimum editor size, open Presets and verify the canvas dimensions and zoom stay unchanged. Save, select, apply and delete a preset. Verify the selected name is visible, deletion persists, and Escape dismisses the panel. Check the wider project name field. |
| Scoped presets and choices | Save the same name for two tools and delete one. Check the other still exists and older global presets are available separately. In both themes, open a dropdown, move with arrow keys, select, and dismiss with Escape. Click the canvas and verify it has no black focus outline. |
| Last-used tool | Choose Text, create a text box, then close and reopen the editor. Verify Text is active even though creating the box temporarily enabled object selection. Restart Qapture and confirm the selected tool and its properties persist. |

Record OS build, physical topology, scaling, and build type. Use a controlled image with distinct sample colors for accuracy. Report capture stage timings with sample counts and nearest-rank p95. For idle memory, report Qapture and associated WebView2 process working sets along with dashboard visibility. Treat process launch to webview readiness separately from first overlay paint.
