# zaqxen Merkdown — Markdown & Mermaid Preview

Turn your Markdown files into easy-to-read previews with interactive Mermaid diagrams, clear tables, and dark or light themes. Everything renders locally—no account or online service needed.

## See it in action

Preview diagrams alongside your notes and tables, switch themes, and save diagrams as images.

![Markdown and Mermaid preview in dark and light mode, with diagram actions](assets/details/preview.gif)

## Vertical diagrams and colors

Read top-to-bottom flows as well as horizontal diagrams, with multiple paths, decisions, and custom Mermaid **classDef** styles. Open **⋯ → Diagram color** in the preview toolbar to choose **Gray**, **Blue**, **Black**, **Green**, **Red**, **Orange**, or **White**. Your diagram color and Auto/Dark/Light selection are remembered after closing previews or restarting VS Code. Your chosen colors also appear in exported PNGs and striped tables. Custom classDef colors remain intact.

![Vertical Mermaid diagram changing from gray to blue to green](assets/details/vertical-colors.gif)

## Features at a glance

- **Markdown and Mermaid together:** read your text, tables, and diagrams in one preview.
- **Dark, Light, and Auto themes:** choose a theme or follow VS Code automatically.
- **Pan, zoom, and fullscreen:** drag to explore larger diagrams and expand a chart for a closer look.
- **Download as image:** hover over a diagram and choose **⋯ → Download as image** to save the complete diagram as a transparent PNG.
- **Copy as Code:** choose **⋯ → Copy as Code** to copy the original Mermaid code, ready to paste and reuse. The surrounding Markdown fences are not included.
- **Monospace preview:** open **⋯ → Mono** to toggle monospace text and tables. Your choice is remembered across restarts.
- **Edit Markdown:** click the pencil icon to open the source. The preview updates as you edit.
- **Set as default preview:** open **⋯ → Set as Default Markdown Viewer** in the preview toolbar to open Markdown files directly in this viewer. Reopen existing tabs to apply the change.

## Get started

1. Install **zaqxen Merkdown — Markdown & Mermaid Preview** from the VS Code Marketplace.
2. Right-click a Markdown file in Explorer and choose **zaqxen Merkdown — Markdown & Mermaid Preview: Open Preview**.
3. Or open a Markdown file and press **Ctrl+Shift+V** (**Cmd+Shift+V** on macOS).

You can also find **Open Preview** in the Command Palette. The shortcut opens this extension's preview; personal keybindings may override it.

To choose or change your default viewer, right-click a Markdown file and select **Open With… → Configure default editor…**. Select **zaqxen Merkdown — Markdown & Mermaid Preview** to use this preview, or **Text Editor** to return to editing by default.

## Explore a diagram

Hover over a diagram to reveal its actions and fullscreen button. Drag to pan, use **Ctrl+wheel** to zoom, or focus the diagram and press **+**, **-**, and **0** to zoom in, zoom out, and reset. Press **Escape** to leave fullscreen.

Try the [sample Markdown](samples/details.md) or the [vertical diagram sample](samples/vertical.md).

**Preview support:** Markdown text, tables, and Mermaid diagrams. Relative images (including animated GIFs) in the Markdown file’s folder or subfolders load automatically. External HTTP/HTTPS images load only when you click **Load external image** for that image. HTML appears as text, and relative file links open in VS Code when clicked; external links remain text.
