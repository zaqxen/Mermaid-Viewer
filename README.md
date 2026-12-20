# zaqxen Merkdown — Markdown & Mermaid Preview

Preview Markdown and Mermaid side by side with your source in VS Code. Search across text and diagram labels, trace a route through a flowchart, or export the whole diagram as a PNG. Merkdown renders diagrams locally.

## From draft to publication

![Complete flowchart showing a draft returning for changes or moving to publication on the website, in a newsletter and on social media](assets/details/publishing.png)

[Open the Mermaid source](samples/publishing.md) and try it in Merkdown. Click **Ready to publish?** and choose **Request changes** to follow the revision loop, or **Publish article** to explore the three channels.

## See it in action

### Animate arrows · 0.1.35

Open **⋯** and click the striped arrow switch. Watch the bands travel from **Review** to **Publish**. Click again to stop them. You can still trace a route with animation off.

![The switch turns moving black stripes on and off along the Ready arrow from Review to Publish](assets/details/animated-arrows.gif)

Normal and thick arrows keep distinct widths. Dotted lines stay dotted, and Mermaid’s own animation takes priority on edges that define one.

### Follow a route · 0.1.32

Click a shape to trace one arrow. At a fork, choose a highlighted destination. Here, **Review** leads to **Approve**. Click empty space or press **Escape** to clear the glow.

![Review highlights two choices, then a glowing dot follows Yes to Approve](assets/details/follow-route.gif)

### Resize and fit columns · 0.1.30

Drag a header divider to adjust the width. Double-click the divider to fit the column to its contents.

![The Task column narrows, widens, then snaps to fit its longest word](assets/details/fit-columns.gif)

### Sort rows · 0.1.27

Click a header to sort in ascending order. Click it again to reverse the order.

![Priority changes from 1, 3, 10 to 10, 3, 1 as the header arrow flips](assets/details/sort-rows.gif)

### Switch to compact tables · 0.1.27

Click **↕** at the table’s upper right to reduce padding and font size. Click again to restore the original spacing.

![The same three rows switch between regular and compact spacing](assets/details/compact-table.gif)

### Find and highlight matches · 0.1.24

Press **Ctrl+F** (**Cmd+F** on macOS) and type a word to highlight it in both Markdown text and Mermaid labels. Press **Enter** for the next match or **Shift+Enter** for the previous one. **Escape** clears the highlights.

![Searching for review highlights the word in a paragraph and a flowchart node. The active match moves between them.](assets/details/find-preview.gif)

### Change diagram colours · 0.1.11

Open **⋯ → Diagram color** and select a swatch. The diagram keeps its layout and zoom.

![A workflow changes from blue to green, orange, purple and back to blue](assets/details/diagram-colors.gif)

### Switch between light and dark · 0.1.8

Open **⋯** and choose the sun for **Light**, the moon for **Dark**, or the monitor for **Auto** to follow VS Code.

![The sun and moon controls switch the same diagram between light and dark themes](assets/details/switch-theme.gif)

[Full preview](assets/details/preview.gif) · [Vertical diagram colours](assets/details/vertical-colors.gif) · [Preview controls diagram](samples/preview-options.md)

## Features at a glance

| Feature | What you can do |
| --- | --- |
| Markdown and Mermaid | Read text, tables, and interactive diagrams together. Open raw `.mmd` and `.mermaid` files without Markdown fences; diagram support depends on the bundled Mermaid renderer. |
| Flowchart labels | Smaller rounded labels sit on their arrows. Slightly lighter shapes help distinguish steps from labels. Long labels wrap on vertical arrows. |
| Appearance | Choose Auto, Dark, or Light in the compact **⋯** menu. |
| Diagram and table colours | Click Black, Gray, White, Blue, Green, Orange, Red, or Purple swatches in two rows of four for immediate changes. Colours also apply to PNG exports; custom classDef styles remain intact. |
| Task checkboxes | Read checked and unchecked task markers in lists or standalone lines. Checkboxes are read-only; edit the source to change them. |
| Table correction | Automatically render recognizable pipe tables with accidental blank lines between headers, separators, or matching data rows. Supports LF, CRLF, and whitespace-only gaps; your source file stays unchanged. |
| Table controls | Click a column header to sort ascending or descending. Drag its right edge to resize, or focus the resize handle and use Left/Right arrows. Hover over a table to show the upper-right compact toggle for smaller padding and text. Words stay intact; wide tables scroll horizontally. These controls affect only the preview. |
| Pie and XY charts | View pastel pie slices with dark percentage labels. XY bars follow your selected diagram colour while lines stay neutral. |
| Interactive treeView | Follow connected branches with file/folder icons and right/down chevrons. Click a chevron to expand or collapse a branch; hover or use keyboard focus for Expand all / Collapse all. |
| Remembered preferences | Keep your theme, colour, font and animation choices across previews and restarts. |
| Pan, zoom, and fullscreen | Drag diagrams, use Ctrl+wheel or +/−/0, and expand a chart. Escape leaves fullscreen. |
| Download as image | Hover over a diagram and choose **⋯ → Download as image** for a transparent PNG. TreeView exports its currently visible branches. |
| Copy as Code | Copy original Mermaid code without the Markdown fences. |
| Follow a route | Click a shape to follow one arrow. At a fork, click a highlighted destination. Click another shape to start over, or click blank space or press Escape to clear. Works independently of continuous animation. |
| Animate diagrams | Use the striped arrow switch in Preview options to animate connectors toward their arrowheads. Two-headed connections alternate direction. PNG exports stay static. |
| Default / Mono pill | Choose between the default font and monospace text and tables using SF Mono, Menlo, Monaco, Consolas, Liberation Mono, Courier New, or the available monospace fallback. |
| Automatic and manual refresh | Refresh automatically when the file changes, including updates saved by another app. Choose **Reload** in Appearance to refresh manually; unsaved editor changes take precedence. |
| Find in preview | Press **Ctrl+F** (**Cmd+F** on macOS) to highlight matching text, including diagram labels. Toggle **Aa** for case-sensitive search, use Enter / Shift+Enter or the arrows to move between matches, and press Escape or close to dismiss. |
| Edit Markdown | Open the source with the pencil; the preview updates as you edit. |
| Default Markdown viewer | Choose **Set as Default Markdown Viewer** to set Merkdown for Markdown and Mermaid files. A VS Code confirmation appears after saving, even if Merkdown is already the default. Reopen existing tabs to apply. |
| Images | Load relative images and GIFs automatically; load external images individually on request. |
| Links | Open relative file links in VS Code and full HTTP/HTTPS links in your external browser. Escaped link syntax is also supported. |
| Local rendering | Preview locally without an account or online service. |

## Get started

1. Install **Merkdown Preview** from the [official VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=zaqxen.mermaid-block-preview).
2. Right-click a Markdown, `.mmd`, or `.mermaid` file in Explorer and choose **zaqxen Merkdown — Markdown & Mermaid Preview: Open Preview**.
3. Or open a Markdown, `.mmd`, or `.mermaid` file and press **Ctrl+Shift+V** (**Cmd+Shift+V** on macOS).

You can also find **Open Preview** in the Command Palette. The shortcut opens this extension's preview; personal keybindings may override it.

To choose or change your default viewer, right-click a Markdown file and select **Open With… → Configure default editor…**. Select **Merkdown Preview** to use this preview, or **Text Editor** to return to editing by default.

## Adjust tables

Words stay intact in table headers and cells. Text can wrap between words; wide tables scroll horizontally within the preview.

Click a column header to sort ascending, then click again to sort descending. The arrow shows the current direction; numbers such as 2 and 10 sort naturally. Drag the right edge of a header to resize its column. Double-click that edge to fit the minimum width required by the header and cell contents (at least 60px), allowing text to wrap between words. Keyboard users can focus the resize handle and press **Left** or **Right** to adjust the width, or **Enter** to auto-fit. Auto-fit uses the current font and compact-mode padding.

Hover over a table, or focus one of its controls, to reveal the floating **Toggle compact table** icon at the upper right. Compact mode reduces padding and slightly reduces the text size; click again to restore the regular layout. Sorting, widths, and compact mode affect only the preview and reset when that table is rebuilt or reopened.

## Find text in the preview

Press **Ctrl+F** (**Cmd+F** on macOS) while the preview is focused. Search prose, tables, and rendered diagram labels without editing the file. Use **Aa** to match case, **Enter** / **Shift+Enter** or the arrow buttons to move between matches, and **Escape** or the close button to dismiss the search.

## Keep the preview up to date

The preview updates as you edit and automatically refreshes when the file is changed or recreated on disk, including changes saved by another app. To refresh it manually, open **Appearance** (the ellipsis menu in the preview toolbar) and select **Reload**. If the source has unsaved changes in VS Code, the preview uses those edits so a reload does not replace them with the saved file.

## Explore a diagram

Hover over a diagram to reveal its actions and fullscreen button. Drag to pan, use **Ctrl+wheel** to zoom, or focus the diagram and press **+**, **-**, and **0** to zoom in, zoom out, and reset. Press **Escape** to leave fullscreen.

Try the [sample Markdown](samples/details.md) or the [vertical diagram sample](samples/vertical.md).

**Preview support:** Markdown text, tables, Mermaid fences, and raw `.mmd` / `.mermaid` diagram files. Raw files use the same diagram controls, live updates, copying, and PNG export; unsupported or invalid Mermaid syntax shows a diagram error. Relative images (including animated GIFs) in the Markdown file’s folder or subfolders load automatically. External HTTP/HTTPS images load only when you click **Load external image** for that image. HTML appears as text, and relative file links open in VS Code when clicked; HTTP/HTTPS links open in your external browser.
