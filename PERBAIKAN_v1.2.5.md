# Luti’o v1.2.5 — OSD diagnostic patch

## Files
- `lib/sys.js`
- `package.json`

## Changes
- Diagnostic scan now records visible top-center windows before filtering by DWM cloaking, size, class, or process.
- Log includes class, process, title (when available), dimensions, coordinates, styles, cloaked state, and window age.
- OSD startup log version synchronized to v1.2.5.
- This is a diagnostic-only patch: it does not add new hide rules or forcibly hide unidentified windows.

## Test
Build and run on the affected Windows laptop, press brightness up/down once or twice, then share `%APPDATA%\\lutio\\osd.log`.
