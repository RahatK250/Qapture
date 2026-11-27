# UI design

Keep Capture, History and Settings visible in a fixed order in the dashboard header. Highlight the current page. Shortcut editing stays under Capture. Empty History explains which editor action creates an editable project. In Image export, keep Browse alongside the editable path and explain the empty-folder default. Show Ctrl+C on Copy image when the editor is wide enough. Let the user choose typography before drawing a text box.

Use indigo `#6254E8` for primary actions and focus emphasis. Pair dark ink with cool light surfaces and use high-contrast equivalents in dark mode. Keep labels readable, controls keyboard accessible, and actions close to the screenshot.

The Annotation Editor has a vertical tool rail on the left of the dark canvas, with an indigo active tool. Undo, redo, fit, and zoom sit above the canvas. Contextual properties remain above the canvas when relevant. Copy, Save, and export format are available in the header.

Presets open in a floating panel so the canvas keeps its dimensions and fit zoom. The panel shows the selected preset and supports applying, saving, and deleting styles. The Project name field widens with the editor.

Use themed preset rows with a color swatch and selected state. Keep the project name and Save to History in the footer, away from annotation controls.

Start the editor at 1280 × 840 logical pixels and constrain it to the monitor work area. Use themed popovers for editor choices and retention settings. Keep keyboard focus visible on controls without a default window outline. Presets show the current tool's styles, with earlier unscoped presets available separately.

Settings groups History, Image export, and Startup into separate cards. Export folder and file name sit side by side on wider windows and stack at the minimum width.

| Surface | Responsibilities |
| --- | --- |
| System tray | Region, full desktop, window capture, History, dashboard, cancel and quit |
| Capture overlay | Frozen desktop, dim outside selection, dimensions, window selection, magnifier and optional move/resize |
| Quick annotation editor | Canvas tools, contextual properties, object actions, zoom, history, copy, Save and pin |
| Dashboard | Capture entry points, region options, recent status, shortcut settings and History navigation |
| History | Project thumbnails, search, import, reopen and deletion |
| Settings | Retention period, storage preferences and startup toggle |

The dashboard opens at 920 × 740 logical pixels, bounded by the monitor work area. Three action cards link to region capture, full desktop copy and window capture. Light and dark themes follow the system.

The default dashboard fits at both the opening size and the 540 × 500 minimum. The header stays in place when expanded settings or errors require the content pane to scroll. The pane keeps its scrollbar hidden and can still be scrolled by mouse, touch, or keyboard focus.

The shortcut list shows current bindings next to a labeled **Edit** button. The selected row focuses a keyboard recorder and displays a valid key combination as keycaps as soon as it is pressed. Validation appears next to the recorder. Saving or cancelling returns focus to **Edit**.

The editor puts multiline text entry over the text object and keeps the properties bar free for styling. Click away or press Ctrl+Enter to commit. Escape discards the edit. Double-click with Select or press F2 on selected text to reopen it. Use Segoe UI and Windows Thai font fallback for both text entry and rendering. Text fields keep normal text clipboard shortcuts. The image Save split button groups format and destination options. Manual History deletion requires confirmation, with Cancel and Delete all together at the trailing edge.
