## 0.1.29 — interactive treeView and diagram rendering — 1 December 2026

- Typecheck, production build and all 18 Node tests passed. The full Chromium suite passed 78 checks; one optional local cleanup-sample test was skipped because that local file is absent.
- Tree checks cover always-visible right/down chevrons, hover/focus-only bulk buttons, touch controls, individual and bulk expansion, keyboard use, height updates, fullscreen, visible-branch PNG export and the copy bridge. Light/Dark screenshots were reviewed during implementation.
- All 41 gallery samples rendered with nonzero bounds and unchanged source. Gallery checks exercise Light/Dark themes, selected contrast and connector-marker rules, plus PNG export for block, C4 context, Cynefin, mindmap and treeView samples.
- Mindmaps render between flowcharts and trees without leaking their force-layout choice. Larger block architecture and existing diagram, Markdown, appearance and interaction regressions passed.
- Native installed-extension behavior and Marketplace publishing are outside this release verification. Gallery checks do not certify every diagram label or pixel; sample-specific limitations remain documented in `samples/diagrams/README.md`.

## Standard checkbox states — 28 November 2026

- Updated read-only task markers to Unicode ☐ / ☑ for `[ ]` / `[x]` and `[X]`. Removed partial `[-]` recognition; it remains literal text. Raw HTML stays escaped.
- Typecheck, build, all 12 parser tests and the focused Chromium checkbox/Reload test passed. No installation or publishing performed.

## Checkbox rendering and preview refresh — 28 November 2026

- Standalone and list task markers render as accessible read-only empty, checked or partial boxes; emphasis remains intact and code/escaped markers stay literal.
- Appearance includes Reload. A per-preview file watcher refreshes changed/recreated files with debounce; unsaved editor text takes precedence. Pending reads are invalidated by editor changes/disposal and watchers are disposed with the panel.
- Typecheck, build, 16 Node tests and all 28 Chromium tests passed. Disk watcher/reload delivery and unsaved protection use mocked VS Code APIs; native installed extension behavior remains unverified. No installation or publishing performed.

## 0.1.23 — Mermaid files and external web links

- Added .mmd/.mermaid custom-editor selectors, Explorer/editor actions, shortcut eligibility and optional default associations. Raw contents become a single Mermaid diagram, preserving exact source for copying and live updates. Rendering remains limited to the bundled Mermaid implementation.
- Normal and escaped HTTP/HTTPS Markdown links are keyboard/mouse accessible and routed through vscode.env.openExternal; relative file links retain vscode.open routing. Host checks require web URLs to belong to the currently rendered document and reject other schemes/unlisted requests.
- Typecheck, build, all 15 Node tests and all 27 Chromium tests passed (39.5s). Checks cover the exact escaped Marketplace URL, inert code/unsafe schemes, separate internal/external actions, raw Mermaid rendering and live updates for both file extensions. Native system-browser launch and installed Explorer actions remain unverified; bridge APIs are mocked in Node tests. No installation or publishing performed.

## 0.1.22 — repeatable default action and short names

- Removed the default-status display, detector and settings listener. Every Set as Default click writes Merkdown associations and shows confirmation after a successful save, including repeat clicks; failure still shows an error.
- Both extension displayName and custom-editor displayName are Merkdown Preview. VS Code owns the picker layout and may append provider detail, now also short. Local version advanced to 0.1.22 to refresh installed name metadata on the next installation.
- Build, typecheck, all 12 Node tests and all 25 Chromium tests passed (33.9s). Regression checks cover repeated set-default requests, success notices when already configured, no default status text, and README flowchart rendering. No installation or publishing was performed.

## Resolver scope alignment and short editor label — 28 November 2026

- Aligned association reads with the installed VS Code resolver: inspect unscoped default/user/workspace values and merge with workspace precedence. Resource/folder-specific effective values are excluded, as in VS Code getAllUserAssociationsForSetting. Both status and set/reset use this read. Regression covers conflicting folder values versus workspace selection.
- Changed the custom editor displayName to Merkdown Preview; Marketplace branding is unchanged. VS Code controls any extension-provider detail appended to its picker entries.
- Build, typecheck and all 12 Node tests passed. Installed-window status remains unverified; this change must not be described as a confirmed native fix.

## Direct default association matching — 28 November 2026

- Replaced language-selector matching with bundled minimatch, using filename-only or normalized full-path candidates and case-insensitive matching. Status and reset share this detector. The earlier language-selector normalization did not resolve the reported installed behavior.
- Regression cases exercise real glob matching for nested Windows URI paths, `*.md`, `*.[mM][dD]`, uppercase `TESTING.MD`, and a path-specific override. The test now rejects any use of the old language-selector matcher. Build, typecheck and all 12 Node tests passed. Native installed behavior still needs verification after reinstall/reload; no settings or installation changes were made.

## Default viewer detection — 28 November 2026

- Normalized filename-only editor association patterns to match nested document paths with the language-selector API. Status reporting and the set/reset command share the same detector. Existing workspace settings were read and confirmed to select Merkdown; they were not changed.
- Build, typecheck, all 12 Node tests and diff whitespace checks passed. The regression mock now rejects unnormalized filename-only patterns.
- Native host verification could not run: VS Code exited with an installation sandbox ACL error. Automatic approval review rejected the optional no-sandbox retry; no permissions were changed and no bypass was used. Native installed-profile behavior remains unverified.

## Compact Appearance and README flow — 28 November 2026

- Added the README edit/appearance Mermaid flowchart; the actual browser renderer passes its rendering check.
- Appearance is 134px wide with eight colours in two rows of four, including purple. Browser checks verify the layout, all eight palettes in dark/light diagrams and tables, saved choices, and PNG export.
- Default/Mono is an accessible switch with checked state and the requested font stack. Default-viewer status distinguishes set, reset to built-in preview, and cleared; confirmation notifications are covered by Node tests.
- Typecheck, build and all 12 Node tests passed. All 24 existing browser cases passed (34.4s); after final status changes, the three directly affected status/font/README cases passed (7.3s). No installation or publishing was performed.

# Appearance changes — 28 November 2026

- TypeScript checking, production build, all 12 Node tests, and diff whitespace checks passed. The default-viewer regression verifies switching back to `vscode.markdown.preview.editor` while preserving unrelated associations; this editor ID was verified in the installed VS Code manifest.
- A focused real Chromium check passed: 168px appearance menu, all seven clickable colour swatches immediately changing diagram nodes and table rows, selected-state updates, the requested Mono font stack, and the enabled reset button message.
- Follow-up: all 24 Playwright browser tests passed (36.4s), including both PNG colour-export regressions. The diagram-menu test helper now dismisses an open Appearance dialog with keyboard Escape and verifies it is hidden before clicking the diagram controls. The earlier failures came from the open dialog intercepting clicks. Native installed-profile default switching remains unverified. No installation, packaging, publishing, or settings changes were performed.

# Verification — 27 November 2026

Version 0.1.12:

- Fixed the packaging layer rather than changing the preview renderer: the source README keeps repository-relative paths, while the VSIX README rewrites images/content links to public HTTPS URLs pinned to commit `324e36bfbf69c6d750639be4a31687677b3ed407`.
- Verified anonymous HTTP 200 responses, image MIME types and byte-for-byte SHA-256 matches for the GIF, three inline screenshots and linked exported PNG. All four inline image URLs in the packaged README are HTTPS; the installed README matches the package.
- Confirmed the animated demo loads and changes frames in the actual VS Code 1.148.0 extension Details tab in a fresh isolated profile. The existing working profile was updated without restarting its active window.
- All nine Node tests and eighteen browser tests passed. The updater now rejects unresolved relative README image URLs before installation. Earlier VSIX builds are preserved. No remote push or Marketplace publishing was performed.
- The working window may show cached extension metadata until it is reloaded; close/reopen Details or run Developer: Reload Window. The Details documentation images need access to the public GitHub image host.

Version 0.1.11:

- TypeScript and build passed; all nine Node tests passed. Default status tests cover inactive/active associations, a more specific override, settings changes and listener cleanup.
- All eighteen browser cases passed across the full run and focused rerun. The new PNG pixel test initially used a data URL blocked by the existing CSP; switching the test to an allowed blob URL passed. No security policy was changed.
- Verified all seven colors in light and dark mode, flowchart/sequence node colors, gray default, saved color restoration, theme/color state preservation, unchanged SVG/zoom and actual green pixels in PNG output. The default button updates its label, pressed state and disabled state from host status.
- Isolated VS Code 1.148.0 smoke test passed after the changes. Native interaction in the installed everyday profile remains unverified.
- Refreshed Details screenshots/GIF using the actual renderer with gray selected. Build them with `node scripts/capture-details.mjs` and `python scripts/animate-details.py` (Pillow required).

Version 0.1.10:

- TypeScript, build and all nine Node tests passed. The custom-editor edit bridge verifies the bound live document, same pane, keyboard focus and error details.
- Isolated VS Code 1.148.0 host passed: configure this custom editor as default, open Markdown through the ordinary file-opening path, then open its live document using the same text-editor API/options as Edit Markdown. Confirmed a focused Text Editor tab in the same pane and unchanged source bytes.
- The native pencil click in the everyday profile remains a manual acceptance check after installing and reloading.

Version 0.1.8:

- Strict TypeScript checking and production build; nine Node tests and sixteen Chromium tests cover the current extension.
- New checks cover icon-only editing, Auto/Dark/Light selection, VS Code and OS theme changes, restored theme selection, page/diagram/menu/error colors, sequence and entity-relationship diagram palettes, striped table rows, preserved diagram DOM/zoom/scroll, and transparent PNG exports in the selected colors.
- The shortcut contribution maps Ctrl+Shift+V (Cmd+Shift+V on macOS) to Merkdown Viewer only when a Markdown text editor has focus. Verified through manifest tests and isolated VS Code extension-host metadata. Native shortcut keypresses in the everyday VS Code profile remain a manual check after reload.
- The isolated VS Code 1.148.0 host also verifies preview-first opening, source focus and file bytes, custom-editor registration, and optional default-editor associations. Those association settings are changed only in the isolated test profile.
- Light and dark previews with table striping and the icon header were visually inspected. PNG export retains transparency and pins the selected theme colors before rasterization.

Manual acceptance after installing: run Developer: Reload Window; open a Markdown text editor and press Ctrl+Shift+V. Check the pencil and theme icons, change VS Code's theme with Auto selected, review tables, and use Copy/PNG export. Native clipboard/Save-dialog delivery, user keybinding conflicts, display scaling and high-contrast themes remain manual checks. The built-in preview command remains available separately; default file opening can still be configured through the existing default-viewer action.

Earlier verification records follow:

Version 0.1.7 verification:

- TypeScript checking and production build passed.
- All nine Node tests passed, including native custom-editor registration, live unsaved updates, default-association updates for user/workspace scopes, preservation of other file types and settings-write failure handling.
- All twelve Chromium tests passed. The export regression decodes the actual PNG and verifies fully transparent background pixels alongside opaque diagram content. The preview's default-viewer button sends the expected action.
- An isolated VS Code 1.148.0 host passed the existing smoke checks plus setting the Markdown default and opening a file with the ordinary `vscode.open` command. The resulting tab was a Merkdown Viewer custom editor, and source bytes were unchanged. Only the project-local test profile's associations were changed.
- The installed everyday VS Code profile and native Explorer clicks were not exercised for this version. Install 0.1.7 and select the default action to use the new behavior there.

Previous version's verification record follows:

Version 0.1.6 was built and tested on Windows. Node.js 22.23.5 is used for VSIX packaging. Stable VS Code APIs are used; no proposed APIs are enabled.

Passed:

- Strict TypeScript typecheck and production bundle build.
- The PowerShell updater was exercised under Windows PowerShell 5.1 from outside the project directory, including a same-version reinstall and preservation of the prior VSIX. It selected the existing project-local Node 22 runtime without changing NVM. Supplying this machine's unsupported Node 18 explicitly failed before build/install as intended. Dependency-refresh/download behavior was not exercised because the dependencies and browser were already present.
- Verified the Merkdown Viewer display name, command title and 256px PNG icon in the manifest tests; visually reviewed the lowercase m/down-arrow icon.
- Eight Node tests: ordered Markdown parsing; exact CRLF/whitespace/final-newline copy payload; fence variants and invalid diagrams; stable identities; inert HTML/images/links; nested fences; extension message handling, unsaved updates, copy validation and disposal; Explorer preview-first selection, optional source editing, panel reuse and unreadable files. The mocked bridge also verifies PNG Save-dialog options, exact exported bytes, cancellation, invalid-image rejection and refusal to overwrite the source.
- Twelve Chromium tests using the real bundled renderer and restrictive CSP: hover-only controls and absence of the former toolbar; independent menus; copy request identity; pointer focus/scroll stability; keyboard menu navigation; pan/zoom/reset; optional Edit Markdown; fullscreen sizing, keyboard focus containment, Escape, scroll/height/transform restoration; valid full-diagram PNG generation; broken-diagram error isolation and copying; unchanged source hashes; live edit retention; inert Markdown; fullscreen-card removal cleanup; denied native-fullscreen fallback; renewal styling; nested diagrams and explicit specialized shapes.
- Three font-size regressions cover 13px, 14px and an oversized 24px Markdown setting: rendered diagram text follows Markdown up to 16px, small diagrams are not enlarged at a wide panel width or fullscreen, the boxes remain proportional to the font, small cards shrink with their content, and the main renewal routes remain straight. The layout uses explicit lower alignment to retain the main path after the font-size change.
- Compared ten ELK placement variants against the supplied renewal source. The selected compact alignment reduces geometric route bends from 24 to 12 without increasing diagram width materially. The browser regression verifies straight confirmation-to-email and email-to-completion routes, and at most 12 bends in the reference graph. Comparison evidence is in `artifacts/layout/`; run `node scripts/layout-probe.mjs` to reproduce it.
- Visually inspected the exported PNG and the preview with its open two-item menu. The PNG includes the complete diagram without UI controls.
- Isolated VS Code 1.148.0 host smoke test: activation, command execution, source focus, clean/dirty behavior, unsaved edits, repeated reveal, unchanged file bytes, selected-resource preview-first opening, no source-editor tab and existing-panel reuse.
- Runtime dependency versions are unchanged from the previously audited build, which reported zero runtime vulnerabilities against the official npm registry.

The browser tests emulate VS Code's message transport. PNG generation is tested in a real browser; native Save-dialog writes and clipboard writes use mocked VS Code APIs. The host smoke test invokes the Explorer command with the selected file URI rather than clicking the native context menu.

Manual acceptance in the installed VS Code profile:

1. Install 0.1.6. In VS Code's Explorer, right-click `samples/diagrams.md` and choose **Merkdown Viewer: Open Preview**. Confirm preview-first opening and hover/focus controls. Choose Edit Markdown only when desired.
2. Open each ellipsis menu. Confirm only **Download as image** and **Copy as Code** appear; one menu does not change another diagram. Paste copied code into an unsaved editor and compare whitespace and the final newline.
3. Download a PNG using the native Save dialog, cancel another download, and open the saved file. Confirm native filesystem delivery and complete chart output.
4. Use the fullscreen icon, then Escape or the icon to return. Confirm native VS Code behavior and restored reading position. Where the host denies native fullscreen, the chart should fill the preview pane instead.
5. Zoom with `+`/`-`, reset with `0`, Ctrl+wheel or drag to pan. Edit prose without saving and confirm unchanged charts retain state. Check narrow panels, dark/high-contrast themes, touch behavior, Windows scaling and accessibility as appropriate.

Earlier VSIX versions are preserved. Packaging stages only the explicit extension artifacts; dependencies, browser/profile data and test files are excluded. No publishing or Notepad++ work was performed.

F5 builds and launches via `.vscode/launch.json`. The real-host smoke test is `tests/vscode/run.cjs`; invoke VS Code with `--extensionDevelopmentPath=<this-folder> --extensionTestsPath=<this-folder>/tests/vscode/run.cjs` and isolated user-data/extensions directories. Run browser tests before the host test when retaining its JSON result, because Playwright cleans `test-results` on startup.
## 0.1.24 release validation - 28 November 2026

- Typecheck and production build passed. All 16 Node tests and 30 Chromium tests passed, including README diagrams, Find in preview, task checkboxes, pie/XY colours, and PNG export regressions.
- Updated the changelog and Marketplace Details README for the included features. Native installed-profile behavior and Marketplace publishing were not exercised.
