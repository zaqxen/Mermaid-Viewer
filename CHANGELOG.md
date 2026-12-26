# Change Log

## 0.1.37

- Fixed a table rendering issue where blank lines between `<br>`, `<br/>` or `<br />` tags split a cell and pushed the remaining rows into plain text.
- Restored empty final cells when the closing pipe appears on a separate line.
- These repairs apply only to the preview. The Markdown file stays unchanged, and other HTML remains plain text.

## 0.1.36

- Added a complete publishing flowchart and its editable Mermaid source to the README and extension Details page.
- Added an animated example showing how Find highlights matches in Markdown text and diagram labels.
- Refreshed the diagram gallery links and included a [flowchart showcase](https://github.com/zaqxen/Mermaid-Viewer/blob/main/samples/mermaid_flowchart_showcase_2.md) covering shapes, connector styles, subgraphs and animations.

## 0.1.35

- Added moving diagonal stripes to solid arrows and the preview options switch. Normal arrows animate at 2px and thick arrows at 4px. The black palette uses black stripes on a contrasting base.
- Kept dotted connectors dotted and preserved Mermaid’s own edge animations. Animation stays out of PNG exports.
- Restored rounded connector labels at 90% of the diagram font size. Shapes and labels use regular text and thin borders. Default shapes are slightly lighter than the badges.
- Kept Yes and No branches distinct in both themes and fixed XY chart lines changing colour with the bars.
- Fixed quotation marks rendered as stray characters in flowchart labels.
- Updated the README with compact previews of arrow animation, route tracing, table controls, diagram colours and themes.

## 0.1.34

- Wrapped long vertical flowchart labels at word boundaries to keep them clear of nearby shapes. The original Mermaid source stays unchanged.

## 0.1.33

- Fixed flowchart labels floating between arrows. Text now sits in a gap on its own connector, including return arrows, parallel paths, self-loops and labelled branches.

## 0.1.32

- Click a connected shape to send a glowing dot along one arrow. The destination stays highlighted until you choose the next step.
- At a fork, choose a highlighted destination. Click an unrelated shape to start a new route, or click blank space or press Escape to clear it.
- Follow routes with continuous animation on or off. Dragging still pans the diagram, and PNG exports omit the glow and moving dot.

## 0.1.31

- Choose Default or Mono from a two-part pill in Preview options.
- Use the animated arrow switch to turn directional connector motion on or off. The setting is remembered across previews and leaves colours, arrowheads and PNG exports unchanged.
- Fade Edit, Preview options and compact table controls until hovered or focused with the keyboard.

## 0.1.30

- Improve Markdown readability in Light and Dark themes with explicit inline-code, code-block, link, quote, heading and separator colours.
- Double-click a table column resize handle to fit its minimum content width, or press Enter on the focused handle. Respect the current font, compact padding and unbroken words while preserving the existing 60px minimum.
- Keep neighbouring column widths stable when resizing and keep the compact toggle aligned with a narrower table's right edge, or the visible right edge of an overflowing table.

## 0.1.29

- Render treeView as an interactive indented tree with file/folder icons, connected branch lines and always-visible right/down chevrons. Support individual branches, keyboard controls, and Expand all / Collapse all on hover or keyboard focus; keep controls visible on touch devices.
- Export the visible tree branches to PNG while preserving the original Mermaid source for copying.
- Fix the mindmap renderer crash by selecting its compatible force layout without changing the layout of other diagrams.
- Improve compatible rectangular block grids, preserving column spans, nested groups, invisible anchors and heading-only blocks.
- Improve text and border contrast across diagram types in Light and Dark themes, including PNG exports. Standardize ordinary C4 arrowheads and move relationship labels away from connector lines.
- Keep connector labels as plain text without backing boxes, and add a diagram sample gallery with browser rendering checks.

## 0.1.28

- Render literal newline escapes in declared state labels as line breaks while preserving original Mermaid source for copying.
- Display state-diagram arrow labels as plain text, without the flowchart label box.
- Automatically align and size the main row of compatible left-to-right flowchart and state-diagram hubs, placing their single outgoing leaf branch below the hub with a labeled vertical arrow.
- Keep ordinary flowchart and state arrowheads consistent and straighten already-collinear connections. Preserve specialized relationship markers, directions, and complex layouts; skip branch rearrangement when it would overlap other nodes.
- Apply the same rendering improvements to the preview and PNG export.

## 0.1.27

- Keep words intact in table headers and cells; allow wide tables to scroll horizontally.
- Resize columns by dragging their right header edge or using Left/Right arrows on a focused resize handle.
- Click column headers to toggle ascending and descending sorting, including natural numeric ordering and sort indicators.
- Show a floating compact toggle at the upper right on hover or keyboard focus, reducing table padding and font size.
- Keep table interactions within the preview without modifying Markdown source, and retain header text in preview search.

## 0.1.26

- Verify automatic correction of a large Markdown table broken by blank lines: all 228 data rows and seven columns render together through the final row without modifying the source file.
- Add an optional local-sample browser regression check. The temporary sample is excluded from Git and the VSIX.

## 0.1.25

- Automatically repair blank lines between recognizable Markdown table headers, separators, and matching data rows before rendering.
- Handle LF, CRLF, and whitespace-only gaps, including spaces and tabs, without modifying the source file.
- Preserve code blocks, Mermaid source, prose boundaries, and separate tables.

## 0.1.24

- Add Find in preview with Ctrl+F / Cmd+F, highlighted matches in prose and diagram labels, case-sensitive search, and next/previous navigation.
- Refresh previews automatically when files change or are recreated on disk, while preserving unsaved editor changes.
- Add a manual Reload button in Appearance.
- Render read-only Markdown task markers as unchecked or checked boxes, including standalone markers.
- Use pastel pie slices with dark percentage labels. Apply the selected XY chart colour to bars and keep lines neutral, including PNG exports.
- Document automatic and manual refresh and fix the README rendering check to cover every diagram.

## 0.1.23

- Open raw .mmd and .mermaid files in the preview, including live updates and existing diagram controls.
- Register Mermaid file extensions for Explorer, editor actions, preview shortcuts, and the optional default viewer.
- Open HTTP/HTTPS Markdown links in the external browser, including escaped link syntax; keep relative links inside VS Code.

## 0.1.22

- Shorten the extension and custom-editor names to Merkdown Preview.
- Make Set as Default Markdown Viewer a repeatable action with a success confirmation; remove default-status text and reset behaviour.
- Compact Appearance into eight colour swatches in two rows of four, including purple.
- Use a Default/Mono switch with the SF Mono, Menlo, Monaco, Consolas, Liberation Mono, Courier New and monospace font stack.
- Document features in a table, add the official Marketplace link and show the edit/appearance flow as a Mermaid diagram.

## 0.1.21

- Prevent wrapping and word breaks in table headers.
- Add a persistent Mono toggle before the default-viewer option for monospace Markdown text and tables.

## 0.1.20

- Remember diagram color and Auto/Dark/Light appearance across closed previews and VS Code restarts using persistent extension storage.
- Apply appearance changes to other open previews.

## 0.1.19

- Added a matching thick top border to table headers.
- Reduced diagram action buttons to 24px.
- Simplified the floating toolbar to Edit and More preview options, with appearance, diagram colors, and default viewer controls in the popup. Removed redundant toolbar and theme-group borders.

## 0.1.18

- Table headers use palette text on the page background with only a thick bottom border; stripes start on the first body row.
- Open relative file links in VS Code, including escaped-parenthesis syntax, with mouse or keyboard.

## 0.1.17

- Expanded the vertical sample with multiple decisions, retries, delivery paths, returns, and classDef outcome colors.
- Table headers and alternating rows now follow the selected diagram palette in light and dark mode.
- Refreshed preview GIFs using the expanded sample.

## 0.1.16

- Support image syntax with escaped parentheses outside code blocks.
- Show image alt text when an image cannot load.

## 0.1.15

- Render relative Markdown images, including animated GIFs, from the document folder and subfolders.
- Ask for a click before loading each external HTTP/HTTPS image; show feedback for missing images.

## 0.1.14

- Simplified the Marketplace Details page to focus on user features, including default preview and Copy as Code.
- Added an animated vertical diagram preview showing color changes.

## 0.1.13

- Renamed the Marketplace listing, editor, commands and preview to **zaqxen Merkdown — Markdown & Mermaid Preview** to distinguish the extension with its publisher name. Existing extension and command IDs remain compatible.

## 0.1.12

- Fixed broken animated demo and screenshot images in VS Code's extension Details tab. Packaged README image and content links now resolve to HTTPS resources pinned to a verified public repository commit.
- Added repository metadata for extension documentation links. Diagram rendering continues to use its bundled local resources.

## 0.1.11

- The default-viewer button reflects the current file's editor association and updates when settings change. An active default is highlighted and disabled.
- Added a diagram color selector: gray (default), blue, black, green, red, orange and white. Colors adapt to light/dark mode and are retained per preview alongside the theme.
- Color changes preserve diagram layout and zoom, and PNG exports use the selected palette.

## 0.1.10

- Added actual Mermaid/table screenshots in dark and light mode, a looping demo GIF and PNG download examples to the extension Details page.
- Fixed Edit Markdown when opened as the default custom editor (the view with the editor dropdown). Open the live source directly in the same pane using VS Code's text-editor API.
- Include the underlying error when source opening fails.

## 0.1.9

- Changed the publisher to `zaqxen`.
- Edit opens the Markdown source in the same editor pane.
- Smaller preview controls stay visible while scrolling.

## 0.1.8

- Replaced Edit Markdown and default-viewer action labels with accessible icon buttons.
- Added Auto, Dark and Light theme icons. Auto follows VS Code; manual selection is retained per preview. Prose, tables, diagrams, errors, menus and PNG colors follow the selected theme without rerendering diagrams.
- Added alternating row backgrounds to Markdown tables.
- Routed Ctrl+Shift+V (Cmd+Shift+V on macOS) to Merkdown Viewer while a Markdown text editor has focus. The built-in preview command remains available separately.

## 0.1.7

- Registered Merkdown Viewer as a selectable Markdown custom editor, including VS Code's Open With and Configure default editor flows.
- Added a Set as Default Markdown Viewer command and preview action. It updates Markdown editor associations in the workspace, or user settings when no workspace is open, preserving other file types.
- Download as image now produces a transparent PNG, preserving diagram nodes, text and connectors without the solid canvas background.

## 0.1.6

- Renamed the extension and preview to **Merkdown Viewer**, with a lowercase m and down-arrow icon. The extension ID and command ID are retained for compatibility.
- Scaled flowchart box padding, minimum width, corner radii, label backgrounds and spacing with the capped Markdown font size. Small preview cards also fit their diagrams instead of retaining a 360px minimum height.
- Added `Update-Extension.ps1` to build, test, package and force-install after changes, including changes that keep the same version. Existing same-version VSIX files are archived before replacement.

## 0.1.5

- Diagram text follows the Markdown preview's normal font size, capped at 16px instead of using a fixed 20px.
- The same typography is used during layout, display and PNG export; small diagrams are not automatically enlarged in wide panels or fullscreen. Manual zoom remains available.

## 0.1.4

- Changed ELK branch alignment to favor compact straight-through paths instead of balanced branches. The renewal reference now has 12 route bends instead of 24; confirmation-to-email and email-to-completion are straight.
- Preserved graph connections, labels, original source, styles and hover/fullscreen/export behavior.

## 0.1.3

- Replaced per-card Code/Preview/Zoom/Reset toolbars with hover/focus ellipsis and fullscreen icons.
- Added Download as image (full-diagram PNG with native Save dialog) and Copy as Code (original Mermaid source).
- Added fullscreen with Escape, focus containment and scroll restoration; embedded environments can use the expanded preview-pane fallback.
- Retained keyboard zoom/reset, drag pan, optional Markdown editing and live unsaved updates.

## 0.1.2

- Added a Markdown-file action to the VS Code Explorer context menu. Right-clicking opens and focuses the selected file's preview without showing its source editor first.
- Added **Edit Markdown** to the preview, opening the bound source file beside it only when requested.
- Kept the active-editor command, unsaved edits and existing preview reuse. Added handling for unreadable files and tests for resource selection, preview-first behavior and optional editing.

## 0.1.1

- Added the supplied reference's charcoal/blue flowchart presentation: rounded nodes, dashed decisions, bold labels, pill edge labels, and rounded orthogonal routing.
- Adapted basic flowchart shapes in the rendering copy while preserving original code, copied source, explicit specialized shapes and connections.
- Sized cards to tall diagrams while retaining the same height across Code/Preview switches; panel resizing preserves card transforms.
- Added the renewal reference sample and browser coverage for styling, source preservation, subgraphs and existing classes.

## 0.1.0

- Initial local VS Code extension with independent Mermaid cards, live Markdown updates, zoom/pan/reset, read-only source, copy and isolated syntax errors.
