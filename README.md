# zaqxen Merkdown — Markdown & Mermaid Preview

A local, read-only VS Code preview with minimal hover controls on each Mermaid diagram. Windows friendly; no account, remote renderer or AI service.

## See the preview

Render Mermaid diagrams alongside your Markdown text and tables. Choose **Dark**, **Light**, or **Auto** to follow VS Code, and download diagrams as transparent **PNG** images.

The looping demo below cycles through real captures of the renderer: dark mode, light mode, and the diagram download menu.

![Animated preview showing a Mermaid flowchart and Markdown table in dark and light mode, then the PNG download menu](assets/details/preview.gif)

### Dark mode: Mermaid and Markdown tables

Diagrams appear inline with the document. Tables have aligned columns and alternating row backgrounds for easy reading.

![Dark-mode preview with a rendered Mermaid flowchart and striped Markdown table](assets/details/dark.png)

### Light mode

Switch themes using the sun and moon buttons in the preview header. Auto follows VS Code's theme. The document, diagrams and tables all adapt to the selected mode.

![Light-mode preview of the same Mermaid flowchart and Markdown table](assets/details/light.png)

### Download diagrams as PNG

Hover over a diagram, open **⋯**, then choose **Download as image**. Select a destination in the Save dialog to save the complete diagram as a transparent PNG. The export uses the selected theme and includes the whole diagram regardless of pan or zoom.

![Diagram action menu showing Download as image and Copy as Code](assets/details/png-menu.png)

[View an actual exported PNG](assets/details/diagram-export.png). Reproduce this preview with [the sample Markdown](samples/details.md).

## Open a Markdown preview

Install `mermaid-block-preview-0.1.13.vsix` using **Extensions → … → Install from VSIX…**, or:

```powershell
code --install-extension .\mermaid-block-preview-0.1.13.vsix
```

In VS Code's Explorer, **right-click a `.md` file → zaqxen Merkdown — Markdown & Mermaid Preview: Open Preview**. This opens the preview first and focuses it; opening the source editor is optional. Choose the **Edit Markdown** pencil icon at the top of the preview to open the source editor in the same pane. Your edits update an open preview automatically; saving remains under your control. The Explorer action also accepts `.markdown`, `.mdown`, `.mkd` and `.mkdn`, including uppercase extensions.

For a Markdown file already open in the text editor, you can also run **zaqxen Merkdown — Markdown & Mermaid Preview: Open Preview** from the Command Palette. That route opens beside the source and preserves its keyboard focus. To make ordinary file clicks open zaqxen Merkdown — Markdown & Mermaid Preview, choose the **Set as Default Markdown Viewer** icon at the top of the preview, or run **zaqxen Merkdown — Markdown & Mermaid Preview: Set as Default Markdown Viewer** from the Command Palette. This updates VS Code's **Workbench → Editor Associations** setting for Markdown extensions in the current workspace (or user settings when no workspace is open), preserving other file types. Reopen existing tabs afterward. More specific file/path associations may still take precedence.

You can also right-click a Markdown file → **Open With… → Configure default editor… → zaqxen Merkdown — Markdown & Mermaid Preview**. To change back, choose **Text Editor** or another viewer there. The extension registers as an optional editor until you select a default. This controls VS Code file opening; Windows File Explorer associations are separate.

**Diagram colors:** use the **Diagram color** selector in the preview header to choose **Gray** (default), **Blue**, **Black**, **Green**, **Red**, **Orange** or **White**. Colors adapt to dark and light mode, and the selection is retained for that preview. Changing colors preserves layout and zoom; PNG exports use the selected colors.

The default-viewer button highlights and reads **Default Markdown Viewer (active)** when zaqxen Merkdown — Markdown & Mermaid Preview is already assigned to the current file. It is disabled while active and updates when editor associations change. Use VS Code’s **Open With… → Configure default editor…** to choose a different default.

The header has a pencil icon for editing and adjacent **Auto**, **Dark** and **Light** theme icons (monitor, moon and sun). Auto follows VS Code's light/dark theme, with the operating-system preference as a fallback outside VS Code. Manual theme choices are retained for that preview. The entire document, diagrams, menus, syntax errors and PNG colors follow the selected mode; diagram layout and zoom are preserved. Markdown tables use alternating row backgrounds in both themes.

**Ctrl+Shift+V** opens zaqxen Merkdown — Markdown & Mermaid Preview while a Markdown text editor has focus (**Cmd+Shift+V** on macOS). This replaces the standard preview shortcut; the built-in Markdown preview command remains available through the Command Palette. Existing personal keybindings can override extension defaults.

Hover over a diagram to reveal **⋯** and its adjacent fullscreen icon. The ellipsis menu contains **Download as image** and **Copy as Code**. Download saves the entire diagram as a transparent PNG with no canvas background through VS Code's Save dialog, regardless of the current zoom/pan. Copy uses VS Code's clipboard API and preserves the original fence body's whitespace, line endings and final newline. For nested list/quote fences, Markdown container indentation is removed. Copies do not include surrounding fences. Broken diagrams still support copying; their image export is disabled.

The fullscreen icon expands just that chart; Escape or the icon returns to the document and restores the reading position. Native fullscreen is requested when permitted; embedded VS Code environments that deny it use an expanded view filling the preview pane. Keyboard focus reveals the controls too, and touch devices keep them visible. Tab reaches controls; Enter/Space activate them; arrow keys navigate the menu. Drag to pan, focus a diagram and use `+`, `-`, `0` to zoom/reset, or Ctrl+wheel to zoom. Ordinary wheel scrolling reads the document.

Flowcharts follow the supplied ChatGPT-style visual reference: a theme-aware canvas, rounded nodes, bold labels, dashed rounded decisions, pill edge labels and orthogonal connectors with rounded corners. The diagram palette defaults to gray and can be changed in the header. Basic rectangle and decision shapes are adapted only for rendering; the original source and graph connections stay intact. Explicit specialized shapes stay intact. This is a local Mermaid/ELK implementation, not a claim of pixel-for-pixel equivalence with ChatGPT. Font metrics, panel width, source topology and layout choices affect exact placement.

Diagram labels use the Markdown preview font size (normally 13–14px), with an automatic maximum of 16px. Small diagrams stay at natural size in both the document and fullscreen; manual zoom remains available. Box padding, minimum width, corner radii and label backgrounds scale proportionally with the font. Small cards fit the diagram with a 160px minimum. The same typography and geometry are used for layout and PNG export.

The layout favors aligned main paths over balanced branches. In the supplied renewal graph, route bends drop from 24 to 12 without changing any connections; the confirmation-to-email and email-to-completion paths are straight.

Unsaved edits update after a short debounce. Unchanged cards retain their DOM, menu and transform; an edited diagram starts fresh. Identical duplicate diagrams have occurrence-based identities, so inserting/removing an identical copy may shift which duplicate retains state. Closing the panel or restarting VS Code resets its state. Cards size to the rendered diagram, up to 12,000 px tall. Export is bounded to 8,192 pixels per side and 16 megapixels in total.

Markdown HTML is displayed as text. Images are represented by their alt text, and links are displayed without navigation. Mermaid is bundled locally in strict security mode; SVG is additionally sanitized. The webview CSP blocks network access, remote images, scripts from Markdown and command URIs. Local blob images are allowed solely to rasterize sanitized diagrams for PNG export. Diagram configuration cannot relax the renderer's security settings. Styles permit inline CSS because Mermaid generates SVG styles.

Try [samples/diagrams.md](samples/diagrams.md): two valid diagrams, a deliberate syntax error, and prose between them.

[samples/renewal.md](samples/renewal.md) contains the renewal flow supplied with the visual reference. Use the same Mermaid source when comparing layouts: extra nodes or different labels necessarily change the graph's layout.

After source changes, run the one-step updater from any working directory:

```powershell
.\Update-Extension.ps1
```

It checks TypeScript, prepares the local browser, regenerates the icon, builds, runs the Node/browser tests, packages and installs into VS Code. It stops on failure and uses `--force` so same-version changes are installed too. Existing same-version VSIX files are archived under `artifacts/releases/`. Run **Developer: Reload Window** in VS Code afterward to load changed code.

Node.js 22.12 or newer is required. The updater uses Node on PATH or an existing project-local cached runtime; it does not change your global Node/NVM configuration. Use `-NodePath 'C:\path\to\node.exe'` to select a runtime, `-CodePath 'C:\path\to\code.cmd'` for the VS Code CLI, or `-RefreshDependencies` to reinstall from `package-lock.json`. Missing dependencies are installed automatically. Initial setup may download dependencies and Chromium. The icon source is `assets/icon.svg`; `scripts/build-icon.mjs` creates its 256px PNG.

Manual development commands:

```powershell
npm ci
npm run typecheck
npm test
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.browsers"
npx playwright install chromium
npm run test:ui
npm run package
```

Press **F5** to launch an Extension Development Host with the sample. The build task runs automatically. See [TESTING.md](TESTING.md) for actual test results and the remaining manual checks. No Marketplace publishing is configured or performed.
