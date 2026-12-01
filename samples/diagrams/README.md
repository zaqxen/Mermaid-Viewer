# Mermaid diagram review samples

One Markdown file per registered diagram type or distinct syntax variant in the bundled Mermaid 12.3.0 renderer. Includes all five C4 views, the ELK flowchart entry point, and four railroad syntaxes. Keyword aliases such as `graph`/`flowchart` and stable/beta spellings are not separate families. `info` is included as a diagnostic sample.

## How to review

Open any linked file with Merkdown Preview. Use its checklist to review labels, geometry, arrows, colours, zoom, fullscreen, copying, and PNG export. Repeat in Light and Dark themes. Source files must remain unchanged.

## Verification scope - 1 December 2026

The gallery browser check loads each file through the actual bundled webview, checks rendering and nonzero visible SVG bounds, saves a screenshot, and verifies unchanged source. **SVG rendered does not mean visually approved.** Theme variations, pixel-perfect placement, and native clipboard/Save-dialog delivery still need review.

Screenshots and machine-readable results are saved locally under `artifacts/diagram-gallery/` and are ignored by Git. Run `node node_modules/@playwright/test/cli.js test diagram-gallery.spec.cjs` after building. Mindmap now requires a successful render. Info uses its visible bounding box for this preview check; its missing export viewBox remains open.

## Samples

| Diagram | Current browser result | Screenshot |
| --- | --- | --- |
| [Agent flow](agent-flow.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/agent-flow.png) |
| [Architecture diagram](architecture.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/architecture.png) |
| [Block diagram](block.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/block.png) |
| [C4 component](c4-component.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/c4-component.png) |
| [C4 container](c4-container.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/c4-container.png) |
| [C4 context](c4-context.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/c4-context.png) |
| [C4 deployment](c4-deployment.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/c4-deployment.png) |
| [C4 dynamic](c4-dynamic.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/c4-dynamic.png) |
| [Class diagram](class.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/class.png) |
| [Cynefin diagram](cynefin.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/cynefin.png) |
| [Entity relationship diagram](entity-relationship.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/entity-relationship.png) |
| [Event modeling](event-modeling.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/event-modeling.png) |
| [Flowchart ELK](flowchart-elk.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/flowchart-elk.png) |
| [Flowchart](flowchart.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/flowchart.png) |
| [Gantt chart](gantt.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/gantt.png) |
| [Git graph](git-graph.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/git-graph.png) |
| [Renderer information](info.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/info.png) |
| [Ishikawa diagram](ishikawa.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/ishikawa.png) |
| [User journey](journey.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/journey.png) |
| [Kanban board](kanban.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/kanban.png) |
| [Mind map](mindmap.md) | Rendered | [PNG](../../artifacts/diagram-gallery/mindmap.png) |
| [Packet diagram](packet.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/packet.png) |
| [Pie chart](pie.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/pie.png) |
| [Quadrant chart](quadrant.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/quadrant.png) |
| [Radar chart](radar.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/radar.png) |
| [Railroad ABNF](railroad-abnf.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/railroad-abnf.png) |
| [Railroad EBNF](railroad-ebnf.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/railroad-ebnf.png) |
| [Railroad PEG](railroad-peg.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/railroad-peg.png) |
| [Railroad diagram](railroad.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/railroad.png) |
| [Requirement diagram](requirement.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/requirement.png) |
| [Sankey diagram](sankey.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/sankey.png) |
| [Sequence diagram](sequence.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/sequence.png) |
| [State diagram](state.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/state.png) |
| [Swimlane diagram](swimlane.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/swimlane.png) |
| [Timeline](timeline.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/timeline.png) |
| [Tree view](tree-view.md) | Interactive outline reviewed | [PNG](../../artifacts/diagram-gallery/tree-view.png) |
| [Treemap](treemap.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/treemap.png) |
| [Use case diagram](use-case.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/use-case.png) |
| [Venn diagram](venn.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/venn.png) |
| [Wardley map](wardley.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/wardley.png) |
| [XY chart](xy-chart.md) | SVG rendered; visual review pending | [PNG](../../artifacts/diagram-gallery/xy-chart.png) |

## Findings to investigate

- [mindmap.md](mindmap.md): Rendered with the mindmap force layout; Auto, Light, Dark and PNG export checked by the browser gallery.
- [info.md](info.md): Version text is visible, but the SVG has no viewBox. PNG export bounds need investigation.
- [event-modeling.md](event-modeling.md): Missing event captions remain open. Shared contrast correction now adjusts the existing lane text.
- [cynefin.md](cynefin.md): Pale-background item labels now receive dark text; contrast is checked in both themes.
- [tree-view.md](tree-view.md): Indented rows with icons, connected branch lines and always-visible right/down chevrons. Expand all and Collapse all appear on hover or keyboard focus (always visible on touch devices). Keyboard control, fullscreen and visible-branch PNG export checked; copying retains the source. Light/Dark presentation reviewed.
- [wardley.md](wardley.md): Shared contrast correction now adjusts dark connectors and guide lines when needed.

## Shared presentation checks

Gallery checks now switch every rendered sample through Light and Dark themes and save separate screenshots. They verify text contrast for C4 nodes and pastel Cynefin labels, C4 exterior borders, transparent connector-label backgrounds, and the common ordinary arrowhead geometry. Specialized arrows and native shapes retain their meaning. These checks supplement the manual visual review; they do not certify every pixel or label in every diagram.

## Larger regression example

[Grouped block architecture](../block-architecture.md) exercises nested groups, spanning titles, invisible anchors, and links between groups.
